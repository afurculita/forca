// Forca fork: the e2e build runs `electron-vite build` directly, which skips two native steps that
// `pnpm dev` runs: the provider-exec helper (run-electron-vite-build.mjs) and the Mac floating
// window add-on (ensure-native-runtime.mjs). Without the helper every chat agent start fails, so a
// fresh checkout's Claude chats never start. Without the add-on the mini player cannot move the
// video window, so mini-player-join.spec.ts fails in a fresh checkout. Both are cached.
import { execFileSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export function ensureE2eProviderExec(root: string): void {
  ensureE2eFloatingWindowAddon(root)
  // Windows chat agents start without the helper (see createProviderSpawnSpec).
  if (process.platform === 'win32') {
    return
  }
  // A child process: Playwright loads setup as CommonJS, and the script uses `import.meta`.
  const script = pathToFileURL(
    path.join(root, 'config/scripts/native-build/posix/unpackaged-provider-exec.mjs')
  ).href
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import { ensureUnpackagedProviderExec } from ${JSON.stringify(script)}; ensureUnpackagedProviderExec()`
    ],
    { cwd: root, stdio: 'inherit' }
  )
}

/** Builds out/native/forca_floating_window.node (Mac only), unless it is newer than its sources. */
function ensureE2eFloatingWindowAddon(root: string): void {
  if (process.platform !== 'darwin') {
    return
  }
  const sourceDir = path.join(root, 'native/macos-floating-window')
  const addon = path.join(root, 'out/native/forca_floating_window.node')
  const sourcesChangedAt = Math.max(
    ...['binding.gyp', 'floating-window.m'].map(
      (file) => statSync(path.join(sourceDir, file)).mtimeMs
    )
  )
  if (existsSync(addon) && statSync(addon).mtimeMs >= sourcesChangedAt) {
    return
  }
  const builder = path.join(
    root,
    'config/scripts/desktop-distribution/macos/build-macos-native-addon.cjs'
  )
  execFileSync(
    process.execPath,
    [
      '-e',
      `require(${JSON.stringify(builder)}).buildMacNativeAddon(${JSON.stringify(path.dirname(addon))}, process.arch, 'macos-floating-window', 'forca_floating_window.node')`
    ],
    { cwd: root, stdio: 'inherit' }
  )
}
