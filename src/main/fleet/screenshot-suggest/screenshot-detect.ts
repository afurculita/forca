import { runProcess } from '@orca/process-host'
import { stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'

async function run(program: string, args: string[]): Promise<{ ok: boolean; stdout: string }> {
  try {
    const result = await runProcess({ program, args, timeoutMs: 5000, maxOutputBytes: 64 * 1024 })
    return { ok: result.code === 0 && !result.timedOut, stdout: result.stdout }
  } catch {
    return { ok: false, stdout: '' }
  }
}

const IMAGE_EXTENSIONS = /\.(png|jpe?g|heic|tiff?|gif|webp)$/i
// macOS writes this onto every screenshot file; copies keep it, so the folder and birth time also count.
const SCREEN_CAPTURE_ATTRIBUTE = 'com.apple.metadata:kMDItemIsScreenCapture'

/** The folder macOS saves screenshots to (Screenshot app > Options > Save to), Desktop by default. */
export async function screenshotFolder(): Promise<string> {
  if (process.env.ORCA_E2E_SCREENSHOT_DIR) {
    return process.env.ORCA_E2E_SCREENSHOT_DIR
  }
  const fallback = join(homedir(), 'Desktop')
  const read = await run('/usr/bin/defaults', ['read', 'com.apple.screencapture', 'location'])
  const location = read.ok ? read.stdout.trim() : ''
  if (!location) {
    return fallback
  }
  const expanded = location.replace(/^~(?=$|\/)/, homedir())
  const info = await stat(expanded).catch(() => null)
  return info?.isDirectory() ? expanded : fallback
}

/** Whether a file is a screenshot made after `since`. */
export async function isNewScreenshot(path: string, since: number): Promise<boolean> {
  const name = basename(path)
  if (name.startsWith('.') || !IMAGE_EXTENSIONS.test(name)) {
    return false
  }
  const info = await stat(path).catch(() => null)
  if (!info?.isFile() || info.size === 0 || info.birthtimeMs < since) {
    return false
  }
  return (await run('/usr/bin/xattr', ['-p', SCREEN_CAPTURE_ATTRIBUTE, path])).ok
}
