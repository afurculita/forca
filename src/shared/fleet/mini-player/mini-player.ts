// Forca fork: the mini player over all apps (fleet/plans/media-player.md, step 4). The video plays
// in Chromium's own picture-in-picture window; a small Forca window of our own carries the full
// controls, under that video window. Sound only gets a pill near the top of the screen instead.
// The main window owns the pages, so it sends this state to main, and main passes it on to the
// mini window. Commands go back the same way.

export const FLEET_MINI_PLAYER_CHANNELS = {
  /** Main window → main: show the mini player in this mode. */
  open: 'fleet:mini-player:open',
  /** Main window → main: the latest state, or null to close the mini player. */
  update: 'fleet:mini-player:update',
  /** Main → main window: run a command on the page that plays. */
  run: 'fleet:mini-player:run',
  /** Main → main window: the mini player closed (any reason). */
  closed: 'fleet:mini-player:closed',
  /** Mini window → main: the state it should show now. */
  getState: 'fleet:mini-player:get-state',
  /** Main → mini window: a new state. */
  state: 'fleet:mini-player:state',
  /** Mini window → main: a button or key. */
  command: 'fleet:mini-player:command',
  /** Mini window → main: the mouse drags the player. */
  drag: 'fleet:mini-player:drag',
  /** Main window → main: a sidebar opened, closed or changed width. */
  layout: 'fleet:mini-player:layout'
} as const

export type MiniPlayerMode = 'video' | 'audio'

export type MiniPlayerChapter = { start: number; title: string }

export type MiniPlayerState = {
  mode: MiniPlayerMode
  pageId: string
  title: string
  artist: string
  artwork: string | null
  faviconUrl: string | null
  /** The page's site, like "youtube.com". */
  site: string
  /** The space the page lives in, or ''. */
  space: string
  paused: boolean
  ended: boolean
  /** Seconds. */
  time: number
  /** Seconds; null for live streams. */
  duration: number | null
  rate: number
  volume: number
  muted: boolean
  hasNext: boolean
  chapters: MiniPlayerChapter[]
  /** Subtitles on or off; null when the page has none Forca can turn on. */
  captions: boolean | null
  /** The quality picked now, like "hd1080"; null when the page offers no choice. */
  quality: string | null
  qualities: string[]
  loop: boolean
  /** SponsorBlock skips sponsor parts; null when it does not apply (not YouTube). */
  skipSponsors: boolean | null
  /** Set by main: the mini window stays over every app. */
  alwaysOnTop: boolean
  /** Set by main: the video sits under the bar or over it, so the joined corners go square. */
  videoSide?: 'below' | 'above'
}

/** The mouse dragging the mini player, in screen points. */
export type MiniPlayerDrag = { phase: 'start' | 'move' | 'end'; x: number; y: number }

export function parseMiniPlayerDrag(raw: unknown): MiniPlayerDrag | null {
  if (!isRecord(raw)) {
    return null
  }
  const { phase, x, y } = raw
  if (phase !== 'start' && phase !== 'move' && phase !== 'end') {
    return null
  }
  if (
    typeof x !== 'number' ||
    typeof y !== 'number' ||
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  ) {
    return null
  }
  return { phase, x, y }
}

/** What the mini player's buttons and keys ask for. */
export type MiniPlayerCommand =
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'toggle' }
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'seekTo'; time: number }
  | { type: 'seekBy'; seconds: number }
  | { type: 'rate'; rate: number }
  | { type: 'volume'; volume: number }
  | { type: 'mute'; muted: boolean }
  | { type: 'captions' }
  | { type: 'loop'; on: boolean }
  | { type: 'quality'; level: string }
  | { type: 'skipSponsors'; on: boolean }
  | { type: 'alwaysOnTop'; on: boolean }
  /** Opens the space and page, with the YouTube panel open. */
  | { type: 'openPanel' }
  /** Opens the space and page, and closes the mini player. */
  | { type: 'goToPage' }
  /** Puts the video back into its page and closes the mini player. */
  | { type: 'close' }

export type FleetMiniPlayerApi = {
  open: (mode: MiniPlayerMode) => void
  update: (state: MiniPlayerState | null) => void
  onRun: (listener: (command: MiniPlayerCommand) => void) => () => void
  onClosed: (listener: () => void) => () => void
  getState: () => Promise<MiniPlayerState | null>
  onState: (listener: (state: MiniPlayerState | null) => void) => () => void
  command: (command: MiniPlayerCommand) => void
  drag: (drag: MiniPlayerDrag) => void
  layoutChanged: () => void
}

export const MINI_PLAYER_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function finite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function short(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

export function parseMiniPlayerMode(raw: unknown): MiniPlayerMode | null {
  return raw === 'video' || raw === 'audio' ? raw : null
}

type PlainCommand = Extract<MiniPlayerCommand, { type: PlainType }>
type PlainType =
  | 'play'
  | 'pause'
  | 'toggle'
  | 'next'
  | 'previous'
  | 'captions'
  | 'openPanel'
  | 'goToPage'
  | 'close'

const PLAIN: Record<PlainType, PlainCommand> = {
  play: { type: 'play' },
  pause: { type: 'pause' },
  toggle: { type: 'toggle' },
  next: { type: 'next' },
  previous: { type: 'previous' },
  captions: { type: 'captions' },
  openPanel: { type: 'openPanel' },
  goToPage: { type: 'goToPage' },
  close: { type: 'close' }
}

function isPlainType(type: string): type is PlainType {
  return Object.hasOwn(PLAIN, type)
}

/** Checks a command that came over IPC; anything unknown is null. */
export function parseMiniPlayerCommand(raw: unknown): MiniPlayerCommand | null {
  if (!isRecord(raw) || typeof raw.type !== 'string') {
    return null
  }
  const type = raw.type
  if (isPlainType(type)) {
    return PLAIN[type]
  }
  const number = (key: string): number | null => finite(raw[key])
  switch (type) {
    case 'seekTo': {
      const time = number('time')
      return time === null ? null : { type, time: Math.max(0, time) }
    }
    case 'seekBy': {
      const seconds = number('seconds')
      return seconds === null ? null : { type, seconds: Math.max(-3600, Math.min(3600, seconds)) }
    }
    case 'rate': {
      const rate = number('rate')
      return rate === null ? null : { type, rate: Math.max(0.25, Math.min(4, rate)) }
    }
    case 'volume': {
      const volume = number('volume')
      return volume === null ? null : { type, volume: Math.max(0, Math.min(1, volume)) }
    }
    case 'mute':
      return typeof raw.muted === 'boolean' ? { type, muted: raw.muted } : null
    case 'loop':
    case 'skipSponsors':
    case 'alwaysOnTop':
      return typeof raw.on === 'boolean' ? { type, on: raw.on } : null
    case 'quality': {
      const level = short(raw.level, 40)
      return /^[a-z0-9]+$/.test(level) ? { type, level } : null
    }
  }
  return null
}

/** Checks a state that came over IPC from the main window. */
export function parseMiniPlayerState(raw: unknown): MiniPlayerState | null {
  if (!isRecord(raw)) {
    return null
  }
  const mode = parseMiniPlayerMode(raw.mode)
  const pageId = short(raw.pageId, 200)
  if (!mode || !pageId) {
    return null
  }
  const chapters = Array.isArray(raw.chapters)
    ? raw.chapters
        .filter(isRecord)
        .map((chapter) => ({
          start: finite(chapter.start) ?? -1,
          title: short(chapter.title, 200)
        }))
        .filter((chapter) => chapter.start >= 0)
        .slice(0, 200)
    : []
  const optionalText = (value: unknown, max: number): string | null =>
    typeof value === 'string' && value ? value.slice(0, max) : null
  const optionalFlag = (value: unknown): boolean | null =>
    typeof value === 'boolean' ? value : null
  return {
    mode,
    pageId,
    title: short(raw.title, 500),
    artist: short(raw.artist, 300),
    artwork: optionalText(raw.artwork, 4000),
    faviconUrl: optionalText(raw.faviconUrl, 4000),
    site: short(raw.site, 200),
    space: short(raw.space, 200),
    paused: raw.paused === true,
    ended: raw.ended === true,
    time: Math.max(0, finite(raw.time) ?? 0),
    duration: finite(raw.duration),
    rate: finite(raw.rate) ?? 1,
    volume: Math.max(0, Math.min(1, finite(raw.volume) ?? 1)),
    muted: raw.muted === true,
    hasNext: raw.hasNext === true,
    chapters,
    captions: optionalFlag(raw.captions),
    quality: optionalText(raw.quality, 40),
    qualities: Array.isArray(raw.qualities)
      ? raw.qualities
          .map((level) => short(level, 40))
          .filter(Boolean)
          .slice(0, 20)
      : [],
    loop: raw.loop === true,
    skipSponsors: optionalFlag(raw.skipSponsors),
    alwaysOnTop: raw.alwaysOnTop !== false
  }
}

export type Box = { x: number; y: number; width: number; height: number }

/** The video bar's height, and the least width its buttons need (the ±10 s buttons hide below 370). */
export const MINI_BAR_HEIGHT = 92
export const MINI_BAR_MIN_WIDTH = 320
/** The sound pill's size. */
export const MINI_PILL_SIZE = { width: 380, height: 52 } as const

/** With no video window found: the bottom right corner, like Chromium's own video window. */
export function barBoundsAlone(workArea: Box): Box {
  const width = 380
  return {
    x: workArea.x + workArea.width - width - 16,
    y: workArea.y + workArea.height - MINI_BAR_HEIGHT - 16,
    width,
    height: MINI_BAR_HEIGHT
  }
}

/** The sound pill: centred near the top of the screen. */
export function pillBounds(workArea: Box): Box {
  return {
    x: workArea.x + Math.round((workArea.width - MINI_PILL_SIZE.width) / 2),
    y: workArea.y + 8,
    width: MINI_PILL_SIZE.width,
    height: MINI_PILL_SIZE.height
  }
}

/**
 * The video window among Forca's own on-screen windows: the biggest one at the floating level
 * that is not the mini player itself. Chromium's picture-in-picture window sits at that level.
 */
export function pickVideoWindow<W extends { id: number; layer: number; bounds: Box }>(
  windows: readonly W[],
  skipIds: readonly number[]
): W | null {
  let best: W | null = null
  for (const window of windows) {
    if (window.layer !== 3 || skipIds.includes(window.id)) {
      continue
    }
    const { width, height } = window.bounds
    if (width < 100 || height < 60) {
      continue
    }
    if (!best || width * height > best.bounds.width * best.bounds.height) {
      best = window
    }
  }
  return best
}
