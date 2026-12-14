// Forca fork: the e2e build runs `electron-vite build` directly, which skips the step in
// run-electron-vite-build.mjs that compiles native/provider-exec. Without that helper every chat
// agent start fails, so a fresh checkout's Claude chats never start. It is cached by fingerprint.
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export function ensureE2eProviderExec(root: string): void {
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
