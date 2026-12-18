// Forca fork: what plays in each browser page, as plain data (fleet/plans/media-player.md, step 1).
// The watcher reads pages with the scripts in now-playing-scripts.ts; this file checks what came
// back, keeps the order "newest sound on top", and says which pages to read next.

export type NowPlayingKind = 'video' | 'audio'

/** What one page's main video or audio element shows right now. */
export type NowPlayingMedia = {
  title: string
  artist: string
  album: string
  /** Cover picture from the page's media session, or null. */
  artwork: string | null
  kind: NowPlayingKind
  paused: boolean
  ended: boolean
  /** Seconds. */
  time: number
  /** Seconds; null for live streams and unknown lengths. */
  duration: number | null
  rate: number
  volume: number
  muted: boolean
  /** Media session actions the page set after Forca first read it (play, nexttrack, ...). */
  actions: string[]
  /** The element is in a picture-in-picture window. */
  pip: boolean
}

export type NowPlayingEntry = NowPlayingMedia & {
  pageId: string
  /** The browser tab that holds the page. */
  tabId: string
  /** The workspace the tab lives in; its space comes from spaceOfWorktree. */
  worktreeId: string
  url: string
  faviconUrl: string | null
  /** When it last started playing (ms); orders the list, newest on top. */
  startedAt: number
  /** When Forca last read it (ms). */
  readAt: number
}

export type NowPlayingCommand =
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
  | { type: 'pip' }
  /** Scrolls the player into view (after Forca opens the page). */
  | { type: 'reveal' }

export type NowPlayingPageHome = {
  tabId: string
  worktreeId: string
  url: string
  faviconUrl: string | null
}

type PageRow = {
  id: string
  workspaceId: string
  worktreeId: string
  url: string
  faviconUrl: string | null
}

/** Paused pages are read on every Nth tick only (their state rarely changes). */
export const PAUSED_READ_EVERY = 5

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function finite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** Checks a page script's answer; anything odd means "nothing to show". */
export function toNowPlayingMedia(raw: unknown): NowPlayingMedia | null {
  if (!raw || typeof raw !== 'object') {
    return null
  }
  const row = raw as Record<string, unknown>
  const time = finite(row.time)
  if (time === null || time < 0) {
    return null
  }
  const duration = finite(row.duration)
  const artwork = text(row.artwork, 2000)
  return {
    title: text(row.title, 300),
    artist: text(row.artist, 200),
    album: text(row.album, 200),
    artwork: /^(https?:|data:image\/)/.test(artwork) ? artwork : null,
    kind: row.kind === 'video' ? 'video' : 'audio',
    paused: row.paused === true,
    ended: row.ended === true,
    time,
    duration: duration !== null && duration > 0 ? duration : null,
    rate: finite(row.rate) ?? 1,
    volume: Math.min(1, Math.max(0, finite(row.volume) ?? 1)),
    muted: row.muted === true,
    actions: Array.isArray(row.actions)
      ? row.actions.filter((action): action is string => typeof action === 'string').slice(0, 20)
      : [],
    pip: row.pip === true
  }
}

/** Where a page lives: its tab and workspace. Null when the page is gone. */
export function findPageHome(
  pagesByWorkspace: Record<string, readonly PageRow[]>,
  pageId: string
): NowPlayingPageHome | null {
  for (const pages of Object.values(pagesByWorkspace)) {
    const page = pages.find((candidate) => candidate.id === pageId)
    if (page) {
      return {
        tabId: page.workspaceId,
        worktreeId: page.worktreeId,
        url: page.url,
        faviconUrl: page.faviconUrl
      }
    }
  }
  return null
}

/** The page's new entry. It keeps its start time while it keeps playing the same thing. */
export function nextEntry(
  previous: NowPlayingEntry | undefined,
  pageId: string,
  media: NowPlayingMedia,
  home: NowPlayingPageHome,
  now: number
): NowPlayingEntry {
  const same = previous !== undefined && previous.title === media.title
  const startedNow = !media.paused && (!same || previous.paused)
  return {
    ...media,
    ...home,
    pageId,
    startedAt: startedNow || !same ? now : previous.startedAt,
    readAt: now
  }
}

/** What the rail shows: the newest thing playing, else the newest paused; finished ones never. */
export function topNowPlaying(byPage: Record<string, NowPlayingEntry>): NowPlayingEntry | null {
  return nowPlayingList(byPage).find((entry) => !entry.ended) ?? null
}

/** How far it has played, 0 to 1; a live stream or unknown length counts as full. */
export function playedFraction(entry: Pick<NowPlayingEntry, 'time' | 'duration'>): number {
  if (entry.duration === null) {
    return 1
  }
  return Math.min(1, Math.max(0, entry.time / entry.duration))
}

/** The workspaces where something plays now (not paused), as one stable string. */
export function playingWorktreesKey(byPage: Record<string, NowPlayingEntry>): string {
  const worktrees = new Set<string>()
  for (const entry of Object.values(byPage)) {
    if (!entry.paused && !entry.ended) {
      worktrees.add(entry.worktreeId)
    }
  }
  return [...worktrees].sort().join('\n')
}

/** Playing first, then paused; newest start on top in each group. */
export function nowPlayingList(byPage: Record<string, NowPlayingEntry>): NowPlayingEntry[] {
  return Object.values(byPage).sort((a, b) => {
    if (a.paused !== b.paused) {
      return a.paused ? 1 : -1
    }
    return b.startedAt - a.startedAt
  })
}

/** Pages to read on this tick: those making sound, those playing, and paused ones now and then. */
export function pagesToRead(args: {
  audible: Record<string, true>
  entries: Record<string, NowPlayingEntry>
  tick: number
}): string[] {
  const pages = new Set(Object.keys(args.audible))
  for (const entry of Object.values(args.entries)) {
    if (!entry.paused || args.tick % PAUSED_READ_EVERY === 0) {
      pages.add(entry.pageId)
    }
  }
  return [...pages]
}

/** How the card is shaped (media-player.md, step 5): video, music, or spoken audio. */
export type NowPlayingShape = 'video' | 'music' | 'podcast'

const PODCAST_HOSTS = [
  'podcasts.apple.com',
  'overcast.fm',
  'pocketcasts.com',
  'castbox.fm',
  'podbean.com',
  'podcasts.google.com',
  'podcastaddict.com',
  'castro.fm'
]

/** Spoken audio runs long and has no next track; music is short or has one. */
const LONG_AUDIO_SECONDS = 20 * 60

function urlParts(url: string): { host: string; path: string } {
  try {
    const parsed = new URL(url)
    return { host: parsed.hostname.replace(/^www\./, ''), path: parsed.pathname }
  } catch {
    return { host: '', path: '' }
  }
}

export function nowPlayingShape(
  entry: Pick<NowPlayingEntry, 'kind' | 'url' | 'duration' | 'actions'>
): NowPlayingShape {
  if (entry.kind === 'video') {
    return 'video'
  }
  const { host, path } = urlParts(entry.url)
  if (PODCAST_HOSTS.some((name) => host === name || host.endsWith(`.${name}`))) {
    return 'podcast'
  }
  if (/\/(episode|episodes|podcast|podcasts|show)(\/|$)/.test(path)) {
    return 'podcast'
  }
  const hasTracks = entry.actions.includes('nexttrack') || entry.actions.includes('previoustrack')
  if (hasTracks) {
    return 'music'
  }
  // Podcast players set the skip actions; music players set next and previous.
  if (entry.actions.includes('seekforward') || entry.actions.includes('seekbackward')) {
    return 'podcast'
  }
  return entry.duration !== null && entry.duration >= LONG_AUDIO_SECONDS ? 'podcast' : 'music'
}

/** The podcast card's speed chip steps through these, then back to 1×. */
export const PODCAST_RATES = [1, 1.25, 1.5, 1.75, 2] as const

export function nextPodcastRate(rate: number): number {
  const next = PODCAST_RATES.find((value) => value > rate + 0.01)
  return next ?? PODCAST_RATES[0]
}

/** Minutes left, rounded up; null when the length is unknown. */
export function minutesLeft(entry: Pick<NowPlayingEntry, 'time' | 'duration'>): number | null {
  if (entry.duration === null) {
    return null
  }
  return Math.max(0, Math.ceil((entry.duration - entry.time) / 60))
}

/** The stack's keys, newest sound on top; the Focus sound (when it plays) goes last. */
export const FOCUS_STACK_KEY = 'focus-sound'

export function stackKeys(
  byPage: Record<string, NowPlayingEntry>,
  focusPlaying: boolean
): string[] {
  const keys = nowPlayingList(byPage).map((entry) => entry.pageId)
  return focusPlaying ? [...keys, FOCUS_STACK_KEY] : keys
}

/** The key the stack shows: the one picked if it is still there, else the top one. */
export function shownStackKey(keys: readonly string[], picked: string | null): string | null {
  return picked !== null && keys.includes(picked) ? picked : (keys[0] ?? null)
}

/** Flips to the next card (or the one before), going round. */
export function flipStack(
  keys: readonly string[],
  current: string | null,
  step: 1 | -1
): string | null {
  if (keys.length === 0) {
    return null
  }
  const index = current === null ? -1 : keys.indexOf(current)
  return keys[(index + step + keys.length) % keys.length] ?? null
}

/**
 * The videos to pause because this one just started (decided 2026-12-18, a setting that is on by
 * default): every other video that plays. Music and podcasts play on; only video gives way.
 */
export function videosToPause(
  next: NowPlayingEntry,
  byPage: Record<string, NowPlayingEntry>
): string[] {
  const startedNow =
    next.kind === 'video' && !next.paused && !next.ended && next.startedAt === next.readAt
  if (!startedNow) {
    return []
  }
  return Object.values(byPage)
    .filter(
      (entry) =>
        entry.pageId !== next.pageId && entry.kind === 'video' && !entry.paused && !entry.ended
    )
    .map((entry) => entry.pageId)
}
