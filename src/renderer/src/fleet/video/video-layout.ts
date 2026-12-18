// Forca fork: the size and spot of the video tools below the video and floating
// (fleet/plans/youtube.md, "Where the tools show"), and the transcript's Follow switch. Kept in
// localStorage like the panel's width.
import { create } from 'zustand'

/** Set on the page's shell while the tools sit below the video; the page leaves that much room. */
export const VIDEO_BOTTOM_PANEL_HEIGHT_VARIABLE = '--forca-browser-bottom-panel-height'

export const VIDEO_BELOW_MIN_HEIGHT = 180
const BELOW_KEY = 'forca.video.belowHeight'
const FLOAT_KEY = 'forca.video.float.v1'
const FOLLOW_KEY = 'forca.video.follow'
const DEFAULT_BELOW = 320

/** The floating card's gap from the shell's right and bottom edges. */
export type VideoFloatSpot = { right: number; bottom: number }
const DEFAULT_SPOT: VideoFloatSpot = { right: 16, bottom: 16 }

function read(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as unknown) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or off: the change lasts for this run.
  }
}

function readSpot(): VideoFloatSpot {
  const saved = read(FLOAT_KEY)
  if (saved && typeof saved === 'object' && 'right' in saved && 'bottom' in saved) {
    const { right, bottom } = saved
    if (typeof right === 'number' && typeof bottom === 'number' && right >= 0 && bottom >= 0) {
      return { right, bottom }
    }
  }
  return DEFAULT_SPOT
}

function readBelow(): number {
  const saved = read(BELOW_KEY)
  return typeof saved === 'number' && saved >= VIDEO_BELOW_MIN_HEIGHT ? saved : DEFAULT_BELOW
}

type VideoLayoutState = {
  /** Height of the tools below the video. */
  below: number
  spot: VideoFloatSpot
  /** The floating card is folded to a small pill. */
  folded: boolean
  setBelow: (height: number) => void
  setSpot: (spot: VideoFloatSpot) => void
  setFolded: (folded: boolean) => void
  /** The transcript shows the sentence being said big, like song lyrics ("Follow"). */
  follow: boolean
  setFollow: (follow: boolean) => void
}

export const useVideoLayout = create<VideoLayoutState>((set) => ({
  below: readBelow(),
  spot: readSpot(),
  folded: false,
  setBelow: (height) => {
    const below = Math.round(Math.max(VIDEO_BELOW_MIN_HEIGHT, height))
    write(BELOW_KEY, below)
    set({ below })
  },
  setSpot: (spot) => {
    const next = {
      right: Math.max(0, Math.round(spot.right)),
      bottom: Math.max(0, Math.round(spot.bottom))
    }
    write(FLOAT_KEY, next)
    set({ spot: next })
  },
  setFolded: (folded) => set({ folded }),
  follow: read(FOLLOW_KEY) === true,
  setFollow: (follow) => {
    write(FOLLOW_KEY, follow)
    set({ follow })
  }
}))
