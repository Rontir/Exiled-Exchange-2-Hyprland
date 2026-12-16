import { UiohookKey } from "uiohook-napi";

export const appClass = "exiled-exchange-2-hyprland";
const overlayClass = `^${appClass}$`;
export const interactiveTitle = "Exiled Exchange 2 Hyprland";
export const previewTitle = interactiveTitle + " Preview";
export const priceEvent = `ee2-price-${process.pid}-`;

// X11 shortcut grabs still expose the physical key to games polling the
// keyboard. Consume modified movement keys before XWayland sees them.
export function priceBindings(title: string, shortcuts: string[]) {
  const keys = shortcuts
    .filter((key) => /^(?:(?:Ctrl|Alt|Shift) \+ )+[WASD]$/.test(key))
    .map(
      (key) =>
        `bind(${luaString(key.toUpperCase())}, ${luaString(priceEvent + key)})`,
    );
  // Only remove handles created by this fork, never the user's bindings.
  return `
    for _, b in ipairs(ee2_price_bindings or {}) do b:remove() end
    ee2_price_bindings = {}
    local function bind(combo, event)
      local b = hl.bind(combo, function()
        local w = hl.get_active_window()
        if not w or not w.xwayland or w.title ~= ${luaString(title)} then
          return {pass_event=true}
        end
        -- Leave the key usable even if the overlay was killed.
        local owner = io.open("/proc/${process.pid}/stat", "r")
        if not owner then return {pass_event=true} end
        owner:close()
        return hl.dispatch(hl.dsp.event(event))
      end, {description="Exiled Exchange 2 price check"})
      table.insert(ee2_price_bindings, b)
    end
    ${keys.join("\n")}
  `;
}

// Scope both rules to this fork. A preview must not take focus from Wine,
// even on a desktop configured to focus windows under the pointer.
export const overlayRule = `
  assert(hl.dsp.send_key_state and hl.dsp.send_shortcut and hl.is_key_down)
  hl.window_rule({
    name = "ee2-hyprland-overlay",
    match = { class = "${overlayClass}", xwayland = true },
    float = true, no_initial_focus = true, focus_on_activate = false, no_anim = true,
    no_blur = true, no_shadow = true, border_size = 0, rounding = 0
  })
  hl.window_rule({
    name = "ee2-hyprland-preview",
    match = { class = "${overlayClass}", title = "^${previewTitle}$", xwayland = true },
    no_focus = true, no_follow_mouse = true
  })
`;

export function focusOverlay(gameTitle: string) {
  // An X11 focus request leaves Hyprland routing input to Wine. Move
  // compositor focus and keep the cursor at the item in the same IPC call.
  return `
    local game = hl.get_active_window()
    local panel = hl.get_window("class:${overlayClass}")
    if not game or not game.xwayland or game.title ~= ${luaString(gameTitle)} then return end
    if not panel or panel.pid ~= ${process.pid} or panel.title ~= "${interactiveTitle}" then return end
    if not panel.mapped or panel.hidden or panel.workspace.id ~= game.workspace.id then return end
    local pos = hl.get_cursor_pos()
    assert(hl.dispatch(hl.dsp.focus({window=panel})).ok)
    hl.dispatch(hl.dsp.cursor.move({x=pos.x,y=pos.y}))
  `;
}

export type GameKey =
  | "Enter"
  | "Home"
  | "Delete"
  | "Escape"
  | "ArrowLeft"
  | "ArrowUp"
  | "ArrowRight"
  | "Ctrl+Enter"
  | "Ctrl+A"
  | "Ctrl+V"
  | "Ctrl+F"
  | "Ctrl+C";

const namedKeys: Record<string, string> = {
  Enter: "Return",
  ArrowLeft: "Left",
  ArrowRight: "Right",
  ArrowUp: "Up",
  ArrowDown: "Down",
  PageUp: "Page_Up",
  PageDown: "Page_Down",
  NumpadDivide: "KP_Divide",
  NumpadEnter: "KP_Enter",
};

// libuiohook and evdev agree on the standard PC scan codes. Use XKB
// names for extended keys instead of passing libuiohook's prefixes.
function xkbKey(name: string) {
  if (!Object.prototype.hasOwnProperty.call(UiohookKey, name))
    throw new Error("Unknown key");
  const code = UiohookKey[name as keyof typeof UiohookKey];
  if (code <= 88) return `code:${code + 8}`;
  if (Object.prototype.hasOwnProperty.call(namedKeys, name))
    return namedKeys[name];
  if (/^(?:Home|End|Insert|Delete|F\d+)$/.test(name)) return name;
  throw new Error("Unsupported extended key");
}

function luaString(value: string) {
  // The title is configurable. Never interpolate untrusted Lua source.
  return (
    '"' +
    Array.from(
      Buffer.from(value),
      (byte) => "\\" + byte.toString().padStart(3, "0"),
    ).join("") +
    '"'
  );
}

export function gameInput(title: string, keys: GameKey[], shortcut?: string) {
  const commands = [
    "local w = hl.get_active_window()",
    `assert(w and w.xwayland and w.title == ${luaString(title)}, "PoE is not active")`,
    // Wine's GetKeyState needs real modifier events, not just Wayland's
    // modifier mask. Never release a Ctrl key that the player is holding.
    `local function tap(key, ctrl)
      local addCtrl = ctrl and not hl.is_key_down("Control_L") and not hl.is_key_down("Control_R")
      if addCtrl then
        hl.dispatch(hl.dsp.send_key_state({window=w,mods="",key="Control_L",state="down"}))
      end
      local result = hl.dispatch(hl.dsp.send_shortcut({window=w,mods=ctrl and "CTRL" or "",key=key}))
      if addCtrl then
        hl.dispatch(hl.dsp.send_key_state({window=w,mods="",key="Control_L",state="up"}))
      end
      assert(result.ok)
    end`,
  ];
  if (shortcut) {
    // Electron grabs the initiating shortcut on the XWayland keyboard.
    // An XSendEvent from libuiohook cannot release this grab.
    const parts = shortcut.split(" + ");
    const key = xkbKey(parts.pop()!);
    if (!parts.every((mod) => ["Ctrl", "Alt", "Shift"].includes(mod))) {
      throw new Error("Unknown modifier");
    }
    const mods = parts.join(" ").toUpperCase();
    commands.push(
      `assert(hl.dispatch(hl.dsp.send_key_state({window=w,mods="${mods}",key="${key}",state="up"})).ok)`,
    );
  }
  for (const stroke of keys) {
    const key = xkbKey(stroke.replace(/^Ctrl\+/, ""));
    commands.push(`tap("${key}", ${stroke.startsWith("Ctrl+")})`);
  }
  return commands.join("\n");
}
