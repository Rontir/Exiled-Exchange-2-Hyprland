import { uIOhook, UiohookKey } from "uiohook-napi";
import type { Hyprland } from "../hyprland/Hyprland";
import type { GameKey } from "../hyprland/commands";
import type { GameWindow } from "../windowing/GameWindow";

export class GameInput {
  constructor(
    private game: GameWindow,
    readonly hyprland?: Hyprland,
  ) {}

  send(keys: GameKey[], shortcut?: string) {
    if (this.hyprland) {
      this.hyprland.send(this.game.title, keys, shortcut);
      return;
    }
    for (const stroke of keys) {
      const key = stroke.replace(/^Ctrl\+/, "") as keyof typeof UiohookKey;
      const ctrl =
        process.platform === "darwin" ? UiohookKey.Meta : UiohookKey.Ctrl;
      uIOhook.keyTap(UiohookKey[key], stroke.startsWith("Ctrl+") ? [ctrl] : []);
    }
  }
}
