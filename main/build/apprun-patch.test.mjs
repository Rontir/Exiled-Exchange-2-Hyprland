import { execFileSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as assert from 'node:assert/strict'

/** @param {import('app-builder-lib').ArtifactCreated} ctx */
export default function (ctx) {
  if (ctx.target.name !== 'appImage') return

  const cwd = mkdtempSync(join(tmpdir(), 'ee2-apprun-'))
  try {
    chmodSync(ctx.file, 0o755)
    execFileSync(ctx.file, ['--appimage-extract', 'AppRun'], { cwd })
    const appRun = readFileSync(join(cwd, 'squashfs-root', 'AppRun'), 'utf8')
    assert.ok(appRun.split('\n').includes('args=("$@" "--ozone-platform=x11")'),
      "AppImage is missing the XWayland launch argument.")
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}
