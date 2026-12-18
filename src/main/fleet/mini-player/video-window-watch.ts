// Forca fork: finds Chromium's picture-in-picture video window on the Mac, so the mini player's
// controls bar can sit right under it (fleet/plans/media-player.md, step 4). Electron gives no
// handle to that window. The Mac's window list does: one small osascript keeps running while the
// mini player shows video, and prints Forca's own floating windows whenever they change.
import type { ChildProcess } from 'node:child_process'
import { spawnProcess } from '@orca/process-host'
import type { Box } from '../../../shared/fleet/mini-player/mini-player'

export type ListedWindow = { id: number; layer: number; bounds: Box }

/** Restart the script now and then, so the script's memory never grows for long. */
const ROUNDS_PER_RUN = 2000

const SCRIPT = `
ObjC.import('CoreGraphics')
ObjC.import('Foundation')
function run(argv) {
  var pid = Number(argv[0])
  var out = $.NSFileHandle.fileHandleWithStandardOutput
  var last = ''
  for (var round = 0; round < ${ROUNDS_PER_RUN}; round++) {
    var raw = $.CGWindowListCopyWindowInfo($.kCGWindowListOptionOnScreenOnly | $.kCGWindowListExcludeDesktopElements, 0)
    var list = ObjC.deepUnwrap(ObjC.castRefToObject(raw)) || []
    var mine = []
    for (var i = 0; i < list.length; i++) {
      var w = list[i]
      if (w.kCGWindowOwnerPID !== pid || !(w.kCGWindowLayer > 0)) { continue }
      var b = w.kCGWindowBounds
      mine.push({ id: w.kCGWindowNumber, layer: w.kCGWindowLayer, bounds: { x: b.X, y: b.Y, width: b.Width, height: b.Height } })
    }
    var text = JSON.stringify(mine)
    if (text !== last) {
      last = text
      out.writeData($(text + '\\n').dataUsingEncoding($.NSUTF8StringEncoding))
    }
    delay(0.3)
  }
}
`

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toBox(value: unknown): Box | null {
  if (!isRecord(value)) {
    return null
  }
  const { x, y, width, height } = value
  return typeof x === 'number' &&
    typeof y === 'number' &&
    typeof width === 'number' &&
    typeof height === 'number'
    ? { x, y, width, height }
    : null
}

function toWindows(line: string): ListedWindow[] | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(line)
  } catch {
    return null
  }
  if (!Array.isArray(parsed)) {
    return null
  }
  const windows: ListedWindow[] = []
  for (const item of parsed) {
    if (!isRecord(item)) {
      continue
    }
    const bounds = toBox(item.bounds)
    if (typeof item.id === 'number' && typeof item.layer === 'number' && bounds) {
      windows.push({ id: item.id, layer: item.layer, bounds })
    }
  }
  return windows
}

/** Calls `onChange` with Forca's floating windows until the returned stop runs. Mac only. */
export function watchFloatingWindows(onChange: (windows: ListedWindow[]) => void): () => void {
  if (process.platform !== 'darwin') {
    return () => undefined
  }
  let child: ChildProcess | null = null
  let stopped = false
  const start = (): void => {
    const proc = spawnProcess({
      program: '/usr/bin/osascript',
      args: ['-l', 'JavaScript', '-e', SCRIPT, String(process.pid)],
      stdio: ['ignore', 'pipe', 'ignore']
    })
    child = proc
    let buffer = ''
    proc.stdout?.setEncoding('utf8')
    proc.stdout?.on('data', (chunk: string) => {
      buffer += chunk
      let end = buffer.indexOf('\n')
      while (end >= 0) {
        const windows = toWindows(buffer.slice(0, end))
        buffer = buffer.slice(end + 1)
        if (windows) {
          onChange(windows)
        }
        end = buffer.indexOf('\n')
      }
    })
    proc.on('error', () => undefined)
    proc.on('exit', (code) => {
      // A clean end is the planned restart; a failure stops for good (no busy loop).
      if (!stopped && code === 0) {
        start()
      }
    })
  }
  start()
  return () => {
    stopped = true
    child?.kill()
  }
}
