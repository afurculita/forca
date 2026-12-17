// Forca fork: the watching tools that run inside a YouTube page (fleet/plans/youtube.md, step 4):
// sponsor skip, speed per channel, and Focus. One small helper lives in the page and acts on the
// player's own events; Forca sends it what to do and collects what happened every second. It uses
// the player's own API (seekTo, setPlaybackRate), so YouTube's controls stay in step.
import type { VideoSegment } from '../../../../shared/fleet/video/video-segments'

export type VideoWatchConfig = {
  /** The video Forca set this up for; '' on pages that are not a video (home, search). */
  videoId: string
  /** Segments to skip by themselves. */
  skip: VideoSegment[]
  /** The channel's remembered speed, or null. */
  speed: number | null
  focus: boolean
  hideComments: boolean
  /** ⌥ over a video in a list reports it, for the summary card (step 6). */
  hover: boolean
  css: string
}

export type VideoWatchEvent =
  | { kind: 'skip'; videoId: string; segment: VideoSegment }
  | { kind: 'speed'; videoId: string; speed: number }

type GuestPlayer = HTMLElement & {
  getCurrentTime?: () => number
  seekTo?: (seconds: number, allowSeekAhead: boolean) => void
  getPlayerState?: () => number
  getPlaybackRate?: () => number
  setPlaybackRate?: (rate: number) => void
  getVideoData?: () => { video_id?: string }
  getPlayerResponse?: () => { videoDetails?: { videoId?: string } }
}

type GuestWatch = {
  config: VideoWatchConfig
  events: VideoWatchEvent[]
  /** Segments the person chose to watch (Undo, or a click on the timeline). */
  letPlay: Record<string, true>
  /** The speed last seen; a change Forca did not make is the person's. */
  speed: number | null
  /** Forca set the speed for the channel (so a channel with none goes back to normal). */
  autoSpeed: boolean
  spedFor: string
  autoplayOffFor: string
  /** Applies the tools to the player now; a helper set up by an older Forca has none. */
  check?: () => void
}

/** Runs in the page (as text): sets up or updates the helper. No outside names. */
export function installVideoWatchInGuest(config: VideoWatchConfig): boolean {
  const win = window as Window & { __forcaWatch?: GuestWatch }
  const doc = document
  const html = doc.documentElement
  html.toggleAttribute('data-forca-focus', config.focus)
  html.toggleAttribute('data-forca-no-comments', config.hideComments)
  let style = doc.getElementById('forca-video-focus')
  if (!style) {
    style = doc.createElement('style')
    style.id = 'forca-video-focus'
    ;(doc.head ?? html).appendChild(style)
  }
  style.textContent = config.css
  if (win.__forcaWatch) {
    win.__forcaWatch.config = config
    win.__forcaWatch.check?.()
    return true
  }
  const state: GuestWatch = {
    config,
    events: [],
    letPlay: {},
    speed: null,
    autoSpeed: false,
    spedFor: '',
    autoplayOffFor: ''
  }
  win.__forcaWatch = state
  const playingId = (player: GuestPlayer): string => {
    try {
      const data = player.getVideoData ? player.getVideoData() : null
      if (data && data.video_id) {
        return data.video_id
      }
      const response = player.getPlayerResponse ? player.getPlayerResponse() : null
      return (response && response.videoDetails && response.videoDetails.videoId) || ''
    } catch {
      return ''
    }
  }
  const keepSpeed = (player: GuestPlayer, id: string): void => {
    if (!player.getPlaybackRate || !player.setPlaybackRate) {
      return
    }
    const rate = player.getPlaybackRate()
    const wanted = state.config.speed
    if (state.spedFor !== id) {
      state.spedFor = id
      if (wanted !== null) {
        if (rate !== wanted) {
          player.setPlaybackRate(wanted)
        }
        state.autoSpeed = true
        state.speed = wanted
      } else if (state.autoSpeed && rate !== 1) {
        player.setPlaybackRate(1)
        state.autoSpeed = false
        state.speed = 1
      } else {
        state.speed = rate
      }
      return
    }
    if (state.speed !== null && rate !== state.speed) {
      state.speed = rate
      state.autoSpeed = false
      state.events.push({ kind: 'speed', videoId: id, speed: rate })
    }
  }
  const autoplayOff = (id: string): void => {
    if (!state.config.focus || state.autoplayOffFor === id) {
      return
    }
    const on = doc.querySelector('.ytp-autonav-toggle-button[aria-checked="true"]')
    if (on instanceof HTMLElement) {
      on.click()
      state.autoplayOffFor = id
    } else if (doc.querySelector('.ytp-autonav-toggle-button')) {
      state.autoplayOffFor = id
    }
  }
  const skip = (player: GuestPlayer, id: string): void => {
    if (!player.seekTo || !player.getCurrentTime || player.getPlayerState?.() !== 1) {
      return
    }
    const now = player.getCurrentTime()
    for (const segment of state.config.skip) {
      if (!state.letPlay[segment.id] && now >= segment.start && now < segment.end - 0.5) {
        player.seekTo(segment.end, true)
        state.events.push({ kind: 'skip', videoId: id, segment })
        return
      }
    }
  }
  // ⌥-hover card (step 6): the video under the pointer, reported through the console, which Forca
  // listens to. It waits a moment so sweeping across a list reports nothing.
  let hovered: Element | null = null
  let shown = ''
  let wait = 0
  const itemOf = (target: EventTarget | null): Element | null => {
    const link = target instanceof Element ? target.closest('a[href*="/watch?v="]') : null
    return link
      ? (link.closest(
          'ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer, ytd-playlist-video-renderer, yt-lockup-view-model'
        ) ?? link)
      : null
  }
  const report = (item: Element | null): void => {
    if (!item) {
      if (shown) {
        shown = ''
        console.debug('__forca_hover__null')
      }
      return
    }
    const link = item.matches('a') ? item : item.querySelector('a[href*="/watch?v="]')
    const href = link instanceof HTMLAnchorElement ? link.href : ''
    const id = href ? (new URL(href, location.href).searchParams.get('v') ?? '') : ''
    if (!state.config.hover || !/^[\w-]{6,20}$/.test(id) || id === shown) {
      return
    }
    const named = item.querySelector('#video-title, h3')
    const title = (named?.textContent || link?.getAttribute('title') || '').trim().slice(0, 300)
    const box = item.getBoundingClientRect()
    shown = id
    console.debug(
      `__forca_hover__${JSON.stringify({ videoId: id, title, rect: [box.left, box.top, box.width, box.height] })}`
    )
  }
  const later = (item: Element | null): void => {
    window.clearTimeout(wait)
    if (item) {
      wait = window.setTimeout(() => report(item), 300)
    }
  }
  doc.addEventListener(
    'mouseover',
    (event) => {
      hovered = itemOf(event.target)
      later(event.altKey ? hovered : null)
    },
    true
  )
  doc.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Alt') {
        later(hovered)
      } else if (event.key === 'Escape') {
        report(null)
      }
    },
    true
  )
  doc.addEventListener('mousedown', () => report(null), true)
  window.addEventListener('scroll', () => report(null), { capture: true, passive: true })
  const check = (): void => {
    const player = doc.getElementById('movie_player') as GuestPlayer | null
    const id = player ? playingId(player) : ''
    // Mid-navigation the player can still hold the last video: wait until it has this one.
    if (!player || !id || id !== state.config.videoId) {
      return
    }
    try {
      keepSpeed(player, id)
      autoplayOff(id)
      skip(player, id)
    } catch {
      // A YouTube change broke one tool; the page keeps working.
    }
  }
  state.check = check
  // The player's own events drive the tools: about four times a second while a video plays (as
  // often as a skip needs), on a speed change and on a new video; nothing while the page is idle.
  // Media events do not bubble, so they are caught on the way down.
  for (const type of ['timeupdate', 'ratechange', 'loadedmetadata', 'play']) {
    doc.addEventListener(type, check, true)
  }
  check()
  return true
}

export function videoWatchScript(config: VideoWatchConfig): string {
  return `(function () {
  try { return (${installVideoWatchInGuest.toString()})(${JSON.stringify(config)}) } catch (error) { return false }
})()`
}

/** What happened since the last call, or null when the helper is gone (the page reloaded). */
export const VIDEO_WATCH_POLL_SCRIPT = `(function () {
  try { var s = window.__forcaWatch; return s ? s.events.splice(0) : null } catch (error) { return null }
})()`

/** Undo, or a click on the timeline: this segment plays from its start. */
export function playSegmentScript(segment: VideoSegment): string {
  return `(function () {
  try { var s = window.__forcaWatch; if (s) { s.letPlay[${JSON.stringify(segment.id)}] = true }
    var p = document.getElementById('movie_player'); if (p && p.seekTo) { p.seekTo(${Number(segment.start)}, true); return true } } catch (error) {}
  return false
})()`
}

const FOCUS = 'html[data-forca-focus]'

/** Focus hides these. Kept here with the rest of the YouTube adapter. */
const FOCUS_HIDDEN = [
  'ytd-reel-shelf-renderer',
  'ytd-rich-shelf-renderer[is-shorts]',
  'ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])',
  'ytd-rich-item-renderer:has(a[href^="/shorts/"])',
  'ytd-video-renderer:has(a[href^="/shorts/"])',
  'ytd-grid-video-renderer:has(a[href^="/shorts/"])',
  'grid-shelf-view-model:has(a[href^="/shorts/"])',
  'ytd-guide-entry-renderer:has(a[title="Shorts"])',
  'ytd-mini-guide-entry-renderer[aria-label="Shorts"]',
  'ytd-browse[page-subtype="home"] ytd-rich-grid-renderer',
  '#related',
  '.ytp-ce-element',
  '.ytp-endscreen-content',
  '.ytp-fullscreen-grid',
  '.videowall-endscreen'
]

export const VIDEO_FOCUS_CSS = `${FOCUS_HIDDEN.map((selector) => `${FOCUS} ${selector}`).join(',\n')},
html[data-forca-no-comments] ytd-comments#comments,
html[data-forca-no-comments] #comments { display: none !important; }`
