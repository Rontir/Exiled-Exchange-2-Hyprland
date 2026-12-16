import { screen, type BrowserWindow } from "electron";
import { OverlayController } from "electron-overlay-window";
import { appClass, interactiveTitle, previewTitle } from "./commands";
import type { Hyprland } from "./Hyprland";
import type { GameWindow } from "../windowing/GameWindow";

// Keep a normal, floating XWayland window. Attaching the native overlay
// directly sets override_redirect and bypasses compositor input routing.
export class HyprlandOverlay {
  private mode: "hidden" | "preview" | "panel" = "hidden";

  constructor(
    private window: BrowserWindow,
    private hyprland: Hyprland,
    private game: GameWindow,
    onDismiss: () => void,
  ) {
    window.on("page-title-updated", (event) => {
      event.preventDefault();
    });
    // XWayland can retain _NET_ACTIVE_WINDOW on an empty workspace or
    // when the user switches to a native Wayland application.
    hyprland.onActiveWindow = (app, title) => {
      if (app === appClass && title === interactiveTitle) {
        hyprland.cancelPanelFocus();
        return;
      }
      if (game.title && title === game.title) {
        if (OverlayController.targetHasFocus) game.isActive = true;
      } else {
        game.isActive = false;
        if (this.mode === "panel") onDismiss();
      }
    };
    window.on("blur", () => {
      if (this.mode === "panel") onDismiss();
    });
    OverlayController.events.on("attach", this.syncBounds);
    OverlayController.events.on("moveresize", this.syncBounds);
    OverlayController.events.on("detach", () => {
      if (this.mode === "panel") onDismiss();
      this.hide();
    });
  }

  show(interactive: boolean) {
    const mode = interactive ? "panel" : "preview";
    if (this.mode === mode) return;
    this.mode = mode;
    this.window.setTitle(interactive ? interactiveTitle : previewTitle);
    this.window.setIgnoreMouseEvents(!interactive);
    this.window.setFocusable(interactive);
    this.syncBounds();
    if (interactive) {
      this.window.show();
      this.hyprland.focusPanel(this.game.title);
    } else {
      this.hyprland.cancelPanelFocus();
      this.window.showInactive();
    }
  }

  hide() {
    if (this.mode === "hidden") return;
    this.mode = "hidden";
    this.hyprland.cancelPanelFocus();
    this.window.hide();
  }

  private syncBounds = () => {
    const { x, y, width, height } = OverlayController.targetBounds;
    if (!width || !height || this.window.isDestroyed()) return;
    const origin = screen.screenToDipPoint({ x, y });
    const size = screen.screenToDipPoint({ x: width, y: height });
    this.window.setBounds({ ...origin, width: size.x, height: size.y });
  };
}
