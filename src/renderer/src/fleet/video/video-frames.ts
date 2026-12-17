// Forca fork: frame grabs in video notes (fleet/plans/youtube.md, step 6). The player's area of the
// page is captured, scaled down to a small JPEG and kept on this machine next to its note. Capped,
// so pictures never fill local storage: the oldest frames go first.
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { runInVideoPage } from './video-actions'

const FRAMES_KEY = 'forca.video.frames.v1'
/** Whether new notes take the frame; the checkbox stays as the person last left it. */
const WITH_FRAME_KEY = 'forca.video.noteFrame.v1'
const MAX_FRAMES = 60
const FRAME_WIDTH = 480
const FRAME_QUALITY = 0.72

/** Where the player is in the page, in the page's CSS pixels. */
const PLAYER_RECT_SCRIPT = `(function () {
  try { var p = document.getElementById('movie_player'); if (!p) { return null }
    var r = p.getBoundingClientRect(); return [r.left, r.top, r.width, r.height] } catch (error) { return null }
})()`

let frames: Record<string, string> | null = null

function load(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(FRAMES_KEY) ?? '{}')
    if (parsed && typeof parsed === 'object') {
      return Object.fromEntries(
        Object.entries(parsed).filter(
          (entry): entry is [string, string] =>
            typeof entry[1] === 'string' && entry[1].startsWith('data:image/jpeg;base64,')
        )
      )
    }
  } catch {
    // Unreadable storage: start empty.
  }
  return {}
}

function store(next: Record<string, string>): void {
  const keys = Object.keys(next)
  frames =
    keys.length > MAX_FRAMES
      ? Object.fromEntries(keys.slice(-MAX_FRAMES).map((key) => [key, next[key]]))
      : next
  try {
    window.localStorage.setItem(FRAMES_KEY, JSON.stringify(frames))
  } catch {
    // Full storage: the frame lasts for this run only.
  }
}

export function withFrameByDefault(): boolean {
  try {
    return window.localStorage.getItem(WITH_FRAME_KEY) === '1'
  } catch {
    return false
  }
}

export function rememberWithFrame(on: boolean): void {
  try {
    window.localStorage.setItem(WITH_FRAME_KEY, on ? '1' : '0')
  } catch {
    // Storage full or off: the choice lasts until the panel closes.
  }
}

export function frameOf(noteId: string): string | null {
  frames ??= load()
  return frames[noteId] ?? null
}

export function keepFrame(noteId: string, dataUrl: string): void {
  store({ ...(frames ?? load()), [noteId]: dataUrl })
}

export function dropFrame(noteId: string): void {
  const { [noteId]: _gone, ...rest } = frames ?? load()
  store(rest)
}

function toRect(raw: unknown): { x: number; y: number; width: number; height: number } | null {
  if (!Array.isArray(raw) || raw.length !== 4 || !raw.every((n) => typeof n === 'number')) {
    return null
  }
  const [x, y, width, height] = raw as number[]
  return width >= 16 && height >= 16
    ? {
        x: Math.max(0, Math.round(x)),
        y: Math.max(0, Math.round(y)),
        width: Math.round(width),
        height: Math.round(height)
      }
    : null
}

/** A PNG data URL made smaller: FRAME_WIDTH wide, as JPEG. */
function shrink(png: string): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(1, FRAME_WIDTH / image.width)
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      const context = canvas.getContext('2d')
      if (!context) {
        resolve(null)
        return
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/jpeg', FRAME_QUALITY))
    }
    image.onerror = () => resolve(null)
    image.src = png
  })
}

/** The frame the video shows now, as a small JPEG data URL; null when it cannot be taken. */
export async function grabVideoFrame(pageId: string): Promise<string | null> {
  const webview = webviewRegistry.get(pageId)
  const rect = toRect(await runInVideoPage(pageId, PLAYER_RECT_SCRIPT, 3000))
  if (!webview || !rect) {
    return null
  }
  try {
    const image = await webview.capturePage(rect)
    return image.isEmpty() ? null : await shrink(image.toDataURL())
  } catch {
    return null
  }
}
