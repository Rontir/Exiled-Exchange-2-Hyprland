# Exiled Exchange 2 Hyprland

A Path of Exile 2 price check overlay for **Linux with Hyprland**. Hover over an item, press **Ctrl+D** and click the stats you want to compare. The game stays visible behind the panel without full-screen blur.

**[Download the Linux x86_64 test build](https://github.com/Rontir/Exiled-Exchange-2-Hyprland/releases/tag/v1.0.104-hyprland.1)** · [Instrukcja po polsku](HYPRLAND.md) · [Report a problem](https://github.com/Rontir/Exiled-Exchange-2-Hyprland/issues)

This is an unofficial fork of [Kvan7/Exiled-Exchange-2](https://github.com/Kvan7/Exiled-Exchange-2) based on 1.0.104. For the original project, see the [upstream downloads](https://kvan7.github.io/Exiled-Exchange-2/download).

## What changed in 1.0.104

[Upstream 1.0.104](https://github.com/Kvan7/Exiled-Exchange-2/releases/tag/v1.0.104) fixes a crash when checking Mageblood and improves Waystone tier detection. The price panel also offers optional links to item tools and new filters for maps and unrevealed modifiers.

## Run the AppImage

Use a Hyprland session with Lua IPC and run Path of Exile 2 through XWayland (Wine or Proton). This build was tested on Hyprland 0.57.2 at 3840 × 2160. Other Wayland compositors and native Wayland game windows are untested.

1. Quit the original overlay to avoid shortcut conflicts.
2. Download the [AppImage](https://github.com/Rontir/Exiled-Exchange-2-Hyprland/releases/download/v1.0.104-hyprland.1/Exiled-Exchange-2-Hyprland-1.0.104-hyprland.1-x86_64.AppImage) and [SHA256SUMS](https://github.com/Rontir/Exiled-Exchange-2-Hyprland/releases/download/v1.0.104-hyprland.1/SHA256SUMS) into the same folder.
3. Open a terminal there and run the following commands. Continue only if the checksum reports `OK`.

```sh
sha256sum -c SHA256SUMS
chmod +x Exiled-Exchange-2-Hyprland-1.0.104-hyprland.1-x86_64.AppImage
./Exiled-Exchange-2-Hyprland-1.0.104-hyprland.1-x86_64.AppImage --sandbox
```

The fork stores settings under `~/.config/exiled-exchange-2-hyprland` by default. It registers window rules at runtime without editing your Hyprland files. Get updates from [this fork's releases](https://github.com/Rontir/Exiled-Exchange-2-Hyprland/releases).

## Default shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl+D | Open a quick price check. Release Ctrl and click filters immediately. |
| Ctrl+Alt+D | Open a price check using the pinned search settings. |
| Esc | Close the panel and return to the game. |
| Shift+Space | Open the overlay menu and settings. |

With WASD movement enabled, Hyprland intercepts **Ctrl+D** and **Ctrl+Alt+D** before the game sees D. This keeps your character still while you check Ritual rewards. Pressing D on its own still moves your character.

Both price checks take mouse focus. With the default settings, clicking outside the panel also closes it.

## Build from source

Run these commands from the repository root on Linux with Node.js and npm installed.

```sh
npm ci --prefix renderer
npm ci --prefix main
npm run build --prefix renderer
npm run build --prefix main
npm run package --prefix main -- --linux AppImage --publish never
```

The AppImage is in `main/dist/`. To install it under `~/Applications` and add a launcher, run `npm run install:hyprland --prefix main`. On first install, the installer imports existing Exiled Exchange 2 preferences if available.

## Troubleshooting

If shortcuts fail, check that the game uses XWayland and that another overlay has not claimed the shortcuts. If a panel is visible but does not accept clicks, include your Hyprland version, display scale, game window mode and the shortcut you pressed in a [bug report](https://github.com/Rontir/Exiled-Exchange-2-Hyprland/issues/new).

## Credits and license

[Rontir](https://github.com/Rontir) maintains this fork and tested the overlay in Path of Exile 2. OpenAI Codex assisted with the Hyprland integration, debugging and testing.

Based on [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2) and [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade). Thanks to the upstream contributors and to [libuiohook](https://github.com/kwhat/libuiohook), [RePoE](https://github.com/brather1ng/RePoE), [poeprices.info](https://www.poeprices.info/) and [poe.ninja](https://poe.ninja/).

[MIT license](LICENSE)
