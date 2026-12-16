import {
  chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync,
  renameSync, rmSync, writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'linux') throw new Error('This installer requires Linux.')

const { name, version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const imageName = 'Exiled-Exchange-2-Hyprland'
const arch = process.arch === 'x64' ? 'x86_64' : process.arch
const image = fileURLToPath(new URL('../dist/' + imageName + '-' + version + '-' + arch + '.AppImage', import.meta.url))
const home = homedir()
const data = process.env.XDG_DATA_HOME || join(home, '.local', 'share')
const config = process.env.XDG_CONFIG_HOME || join(home, '.config')
const apps = join(home, 'Applications')
const executable = join(apps, imageName + '.AppImage')
const desktopDir = join(data, 'applications')
const iconDir = join(data, 'icons', 'hicolor', '256x256', 'apps')

if (!existsSync(image)) throw new Error('Build the AppImage before installing it.')
mkdirSync(apps, { recursive: true })
const staging = mkdtempSync(join(apps, '.ee2-install-'))
try {
  const temp = join(staging, 'app.AppImage')
  copyFileSync(image, temp)
  chmodSync(temp, 0o755)
  renameSync(temp, executable)
} finally {
  rmSync(staging, { recursive: true, force: true })
}

mkdirSync(iconDir, { recursive: true })
copyFileSync(new URL('./icons/256x256.png', import.meta.url), join(iconDir, name + '.png'))
mkdirSync(desktopDir, { recursive: true })
const command = executable
  .replace(/["$\x60\\]/g, '\\$&')
  .replaceAll('\\', '\\\\')
  .replaceAll('%', '%%')
writeFileSync(join(desktopDir, name + '.desktop'), [
  '[Desktop Entry]',
  'Type=Application',
  'Name=Exiled Exchange 2 Hyprland',
  'Comment=Check Path of Exile 2 item prices on Hyprland',
  'Comment[pl]=Wycena przedmiotów w Path of Exile 2 na Hyprlandzie',
  'Exec="' + command + '" --sandbox',
  'Icon=' + name,
  'StartupWMClass=' + name,
  'Terminal=false',
  'StartupNotify=false',
  'Categories=Utility;',
  'Keywords=PoE2;Path of Exile;Trade;',
  '',
].join('\n'))

// Seed only a new profile. Leave existing preferences and the stock app alone.
const original = join(config, 'exiled-exchange-2', 'apt-data', 'config.json')
const target = join(config, name, 'apt-data')
const settings = join(target, 'config.json')
if (!existsSync(settings) && existsSync(original)) {
  try {
    const prefs = JSON.parse(readFileSync(original, 'utf8'))
    if (prefs.overlayBackground === 'rgba(129, 139, 149, 0.15)') {
      prefs.overlayBackground = 'rgba(255, 255, 255, 0)'
    }
    mkdirSync(target, { recursive: true, mode: 0o700 })
    writeFileSync(settings, JSON.stringify(prefs), { flag: 'wx', mode: 0o600 })
    console.log('Copied existing EE2 preferences to the new profile.')
  } catch {
    console.warn('Could not import EE2 preferences. The fork can start with defaults.')
  }
}
console.log('Installed ' + executable)
