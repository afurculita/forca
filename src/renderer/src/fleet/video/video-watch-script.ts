// Forca fork: the watching tools that run inside a YouTube page (fleet/plans/youtube.md, step 4):
// sponsor skip, speed per channel, and Focus. One small helper lives in the page; Forca sends it
// what to do and collects what happened every second. It uses the player's own API (seekTo,
// setPlaybackRate), so YouTube's controls stay in step.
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
  window.setInterval(() => {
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
  }, 250)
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
