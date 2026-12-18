// Forca fork: Settings › Video and the speed each channel plays at (fleet/plans/youtube.md, step 4
// and rule 6).
// Kept in localStorage like the other video stores.
import { create } from 'zustand'
import {
  VIDEO_SEGMENT_CATEGORIES,
  type VideoSegmentCategory
} from '../../../../shared/fleet/video/video-segments'
import { videoLanguage } from './video-languages'

const SETTINGS_KEY = 'forca.video.settings.v1'
const SPEEDS_KEY = 'forca.video.speeds.v1'
const MAX_CHANNELS = 500

/**
 * Where the video tools show: docked in the page beside the video, in YouTube's own sidebar, in
 * Forca's right sidebar, below the video, or as a card floating over the page.
 */
export type VideoPlace = 'page' | 'youtube' | 'sidebar' | 'below' | 'floating'

export const VIDEO_PLACES: readonly VideoPlace[] = [
  'page',
  'youtube',
  'sidebar',
  'below',
  'floating'
]

export type VideoSettings = {
  /** The AI summary and "Find a moment". Off: no transcript goes to the model from the panel. */
  ai: boolean
  /** Ask SponsorBlock for segments at all. Off: nothing leaves the machine. */
  segments: boolean
  /** Categories skipped by themselves; the rest only show on the panel's timeline. */
  skip: VideoSegmentCategory[]
  /** Hide Shorts, home feed suggestions, the up-next list, end screens; turn autoplay off. */
  focus: boolean
  hideComments: boolean
  speedPerChannel: boolean
  /** The language transcript lines are translated into (a code from VIDEO_LANGUAGES), or null. */
  translateTo: string | null
  /** ⌥ over a video in YouTube's lists shows a summary card. Loads the video out of sight. */
  hoverCards: boolean
  /** "Sum up the playlist" on a video that plays from a playlist. Loads each video out of sight. */
  playlist: boolean
  place: VideoPlace
}

export const DEFAULT_VIDEO_SETTINGS: VideoSettings = {
  ai: true,
  segments: true,
  skip: ['sponsor'],
  focus: false,
  hideComments: false,
  speedPerChannel: true,
  translateTo: null,
  hoverCards: false,
  playlist: false,
  // Over YouTube's own suggestions column, so the video keeps its size (falls back to 'page').
  place: 'youtube'
}

function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as unknown) : null
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Full or blocked storage: the change lasts for this run only.
  }
}

function flag(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

export function toVideoSettings(raw: unknown): VideoSettings {
  const saved = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const skip = Array.isArray(saved.skip)
    ? VIDEO_SEGMENT_CATEGORIES.filter((category) => (saved.skip as unknown[]).includes(category))
    : DEFAULT_VIDEO_SETTINGS.skip
  return {
    ai: flag(saved.ai, DEFAULT_VIDEO_SETTINGS.ai),
    segments: flag(saved.segments, DEFAULT_VIDEO_SETTINGS.segments),
    skip,
    focus: flag(saved.focus, DEFAULT_VIDEO_SETTINGS.focus),
    hideComments: flag(saved.hideComments, DEFAULT_VIDEO_SETTINGS.hideComments),
    speedPerChannel: flag(saved.speedPerChannel, DEFAULT_VIDEO_SETTINGS.speedPerChannel),
    translateTo:
      typeof saved.translateTo === 'string' && videoLanguage(saved.translateTo)
        ? saved.translateTo
        : null,
    hoverCards: flag(saved.hoverCards, DEFAULT_VIDEO_SETTINGS.hoverCards),
    playlist: flag(saved.playlist, DEFAULT_VIDEO_SETTINGS.playlist),
    place: VIDEO_PLACES.find((place) => place === saved.place) ?? 'youtube'
  }
}

/** Playback speeds YouTube offers; anything else from storage is dropped. */
function isSpeed(value: unknown): value is number {
  return typeof value === 'number' && value >= 0.25 && value <= 4
}

export function toChannelSpeeds(raw: unknown): Record<string, number> {
  const speeds: Record<string, number> = {}
  if (raw && typeof raw === 'object') {
    for (const [channel, speed] of Object.entries(raw)) {
      if (channel && isSpeed(speed)) {
        speeds[channel] = speed
      }
    }
  }
  return speeds
}

/** Remembers `speed` for `channel`; normal speed forgets the channel. Oldest channels go first. */
export function withChannelSpeed(
  speeds: Record<string, number>,
  channel: string,
  speed: number
): Record<string, number> {
  const { [channel]: _old, ...rest } = speeds
  if (!isSpeed(speed) || speed === 1) {
    return rest
  }
  const names = Object.keys(rest)
  const kept = names.length >= MAX_CHANNELS ? names.slice(names.length - MAX_CHANNELS + 1) : names
  return { ...Object.fromEntries(kept.map((name) => [name, rest[name]])), [channel]: speed }
}

type VideoSettingsState = VideoSettings & {
  speeds: Record<string, number>
  set: (change: Partial<VideoSettings>) => void
  setSkip: (category: VideoSegmentCategory, on: boolean) => void
  rememberSpeed: (channel: string, speed: number) => void
  forgetSpeeds: () => void
}

export const useVideoSettings = create<VideoSettingsState>((set, get) => {
  const save = (): void => {
    const {
      ai,
      segments,
      skip,
      focus,
      hideComments,
      speedPerChannel,
      translateTo,
      hoverCards,
      playlist,
      place
    } = get()
    writeJson(SETTINGS_KEY, {
      ai,
      segments,
      skip,
      focus,
      hideComments,
      speedPerChannel,
      translateTo,
      hoverCards,
      playlist,
      place
    })
  }
  return {
    ...toVideoSettings(readJson(SETTINGS_KEY)),
    speeds: toChannelSpeeds(readJson(SPEEDS_KEY)),
    set: (change) => {
      set(change)
      save()
    },
    setSkip: (category, on) => {
      const others = get().skip.filter((entry) => entry !== category)
      set({
        skip: VIDEO_SEGMENT_CATEGORIES.filter(
          (entry) => others.includes(entry) || (on && entry === category)
        )
      })
      save()
    },
    rememberSpeed: (channel, speed) => {
      const speeds = withChannelSpeed(get().speeds, channel, speed)
      set({ speeds })
      writeJson(SPEEDS_KEY, speeds)
    },
    forgetSpeeds: () => {
      set({ speeds: {} })
      writeJson(SPEEDS_KEY, {})
    }
  }
})
