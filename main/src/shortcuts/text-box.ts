import type { GameKey } from "../hyprland/commands";
import type { GameInput } from "./GameInput";
import type { HostClipboard } from "./HostClipboard";
import type { OverlayWindow } from "../windowing/OverlayWindow";

const PLACEHOLDER_LAST = "@last";
const AUTO_CLEAR = [
  "#", // Global
  "%", // Party
  "@", // Whisper
  "$", // Trade
  "&", // Guild
  "/", // Command
];

export function typeInChat(
  text: string,
  send: boolean,
  clipboard: HostClipboard,
  input: GameInput,
  shortcut: string,
) {
  clipboard.restoreShortly((clipboard) => {
    const keys: GameKey[] = [];

    if (text.startsWith(PLACEHOLDER_LAST)) {
      text = text.slice(`${PLACEHOLDER_LAST} `.length);
      clipboard.writeText(text);
      keys.push("Ctrl+Enter");
    } else if (text.endsWith(PLACEHOLDER_LAST)) {
      text = text.slice(0, -PLACEHOLDER_LAST.length);
      clipboard.writeText(text);
      keys.push("Ctrl+Enter");
      keys.push("Home");
      // press twice to focus input when using controller
      keys.push("Home");
      keys.push("Delete");
    } else {
      clipboard.writeText(text);
      keys.push("Enter");
      if (!AUTO_CLEAR.includes(text[0])) {
        keys.push("Ctrl+A");
      }
    }

    keys.push("Ctrl+V");

    if (send) {
      keys.push("Enter");
      // restore the last chat
      keys.push("Enter");
      keys.push("ArrowUp");
      keys.push("ArrowUp");
      keys.push("Escape");
    }
    input.send(keys, shortcut);
  });
}

export function stashSearch(
  text: string,
  clipboard: HostClipboard,
  overlay: OverlayWindow,
  input: GameInput,
  shortcut?: string,
) {
  clipboard.restoreShortly((clipboard) => {
    overlay.assertGameActive();
    clipboard.writeText(text);
    input.send(["Ctrl+F", "Ctrl+V", "Enter"], shortcut);
  });
}
