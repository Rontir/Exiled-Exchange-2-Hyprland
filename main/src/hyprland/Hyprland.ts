import { createConnection } from "node:net";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { app, screen, type Point } from "electron";
import type { Logger } from "../RemoteLogger";
import type { GameWindow } from "../windowing/GameWindow";
import {
  focusOverlay,
  gameInput,
  type GameKey,
  overlayRule,
  priceBindings,
  priceEvent,
} from "./commands";

const { XDG_RUNTIME_DIR, HYPRLAND_INSTANCE_SIGNATURE } = process.env;
const socketDir =
  process.platform === "linux" &&
  XDG_RUNTIME_DIR &&
  HYPRLAND_INSTANCE_SIGNATURE &&
  !process.argv.includes("--no-hyprland")
    ? join(XDG_RUNTIME_DIR, "hypr", HYPRLAND_INSTANCE_SIGNATURE)
    : undefined;

export const isHyprland = Boolean(socketDir);

async function request(command: string) {
  return await new Promise<string>((resolve, reject) => {
    const socket = createConnection(join(socketDir!, ".socket.sock"));
    let reply = "";
    socket.setEncoding("utf8");
    socket.setTimeout(1000, () => socket.destroy(new Error("IPC timeout")));
    socket.on("error", reject);
    socket.on("connect", () => socket.write(command));
    socket.on("data", (chunk: string) => {
      reply += chunk;
    });
    socket.on("end", () => {
      resolve(reply.trim());
    });
  });
}

async function evaluate(lua: string) {
  if ((await request("/eval " + lua)) !== "ok") {
    throw new Error("Hyprland rejected the request");
  }
}

interface ActiveWindow {
  title: string;
  xwayland: boolean;
  at: [number, number];
  size: [number, number];
}

export class Hyprland {
  private focusTimer?: NodeJS.Timeout;
  private bindings = "";
  onPriceCheck?: (shortcut: string) => void;
  onActiveWindow?: (appClass: string, title: string) => void;

  private constructor(private logger: Logger) {}

  static async connect(logger: Logger) {
    if (!socketDir) return;
    try {
      await evaluate(overlayRule);
    } catch {
      logger.write(
        "error [Hyprland] Lua IPC unavailable. Falling back to X11.",
      );
      return;
    }
    const hyprland = new Hyprland(logger);
    app.once("before-quit", () => {
      hyprland.setPriceBindings("", []);
    });
    const events = createConnection(join(socketDir, ".socket2.sock"));
    const lines = createInterface({ input: events });
    lines.on("error", () => {
      logger.write("warn [Hyprland] Lost event socket.");
    });
    lines.on("line", (line) => {
      if (line.startsWith("custom>>" + priceEvent)) {
        hyprland.onPriceCheck?.(
          line.slice("custom>>".length + priceEvent.length),
        );
      }
      if (line.startsWith("activewindow>>")) {
        const client = line.slice("activewindow>>".length);
        const comma = client.indexOf(",");
        if (comma >= 0) {
          hyprland.onActiveWindow?.(
            client.slice(0, comma),
            client.slice(comma + 1),
          );
        }
      }
      if (line === "configreloaded>>") {
        evaluate(overlayRule + hyprland.bindings).catch(() => {
          logger.write("error [Hyprland] Failed to reapply overlay rule.");
        });
      }
    });
    logger.write("info [Hyprland] XWayland overlay and game input ready.");
    return hyprland;
  }

  setPriceBindings(title: string, shortcuts: string[]) {
    this.bindings = priceBindings(title, shortcuts);
    evaluate(this.bindings).catch(() => {
      this.logger.write(
        "warn [Hyprland] Price shortcut interception failed. Using X11 shortcuts.",
      );
    });
  }

  cancelPanelFocus() {
    clearTimeout(this.focusTimer);
  }

  focusPanel(gameTitle: string) {
    this.cancelPanelFocus();
    // Mapping a fullscreen-sized XWayland surface can take several frames.
    // The activewindow event cancels retries once the compositor confirms
    // focus. Each request also checks the active game and the panel PID.
    const focus = focusOverlay(gameTitle);
    const attempt = (delay: number) => {
      this.focusTimer = setTimeout(() => {
        evaluate(focus).catch(() => {
          this.logger.write("warn [Hyprland] Could not focus the overlay.");
        });
        if (delay < 256) attempt(delay * 2);
      }, delay);
    };
    attempt(16);
  }

  async cursorPosition(game: GameWindow) {
    // Electron caches the last position over its own XWayland window.
    // Convert the live compositor position to the game's X11 coordinate
    // space before applying Electron's device scale.
    try {
      const [cursor, active] = await Promise.all([
        request("j/cursorpos"),
        request("j/activewindow"),
      ]);
      const pos: Point = JSON.parse(cursor);
      const win: ActiveWindow = JSON.parse(active);
      if (!win.xwayland || win.title !== game.title) return;
      const { x, y, width, height } = game.bounds;
      return screen.screenToDipPoint({
        x: x + Math.round(((pos.x - win.at[0]) * width) / win.size[0]),
        y: y + Math.round(((pos.y - win.at[1]) * height) / win.size[1]),
      });
    } catch {
      this.logger.write("warn [Hyprland] Could not locate the item cursor.");
    }
  }

  async send(title: string, keys: GameKey[], shortcut?: string) {
    try {
      await evaluate(gameInput(title, keys, shortcut));
    } catch {
      this.logger.write(
        "warn [Hyprland] Could not send input to the active PoE window.",
      );
    }
  }
}
