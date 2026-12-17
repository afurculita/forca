// Forca fork: the YouTube adapter (fleet/plans/youtube.md, step 1). Everything Forca knows about
// YouTube's page lives here, so a change on their side breaks one file. Each function runs inside
// the page (sent as its source text), so it may use only its own arguments and browser globals.
// Tested 2026-12-16 on youtube.com: caption downloads come back empty without YouTube's own token,
// so the transcript is read from YouTube's own "Show transcript" panel, kept off screen meanwhile.

/** What a page script gets back about the video. Values are checked again in the renderer. */
export type GuestVideoInfo = {
  videoId: string
  title: string
  channel: string
  lengthSeconds: number
  description: string
  /** Chapters as YouTube lists them on the page: `m:ss` + title. */
  chapters: { time: string; title: string }[]
  hasCaptions: boolean
}

export type GuestTranscript = { lines: { time: string; text: string }[] }

type PlayerResponse = {
  videoDetails?: {
    videoId?: string
    title?: string
    author?: string
    lengthSeconds?: string
    shortDescription?: string
  }
  captions?: { playerCaptionsTracklistRenderer?: { captionTracks?: unknown[] } }
}

type Player = HTMLElement & {
  getPlayerResponse?: () => PlayerResponse | undefined
  getCurrentTime?: () => number
  getPlayerState?: () => number
  seekTo?: (seconds: number, allowSeekAhead: boolean) => void
}

/** The video's facts from the player (current even after in-page navigation), or null. */
export function readVideoInfoInGuest(doc: Document): GuestVideoInfo | null {
  const player = doc.getElementById('movie_player') as Player | null
  const response = player?.getPlayerResponse?.()
  const details = response?.videoDetails
  if (!details?.videoId) {
    return null
  }
  const chapters: { time: string; title: string }[] = []
  const items = doc.querySelectorAll(
    '[target-id="engagement-panel-macro-markers-description-chapters"] ytd-macro-markers-list-item-renderer'
  )
  for (const item of Array.from(items)) {
    const time = (item.querySelector('#time')?.textContent ?? '').trim()
    const title = (
      item.querySelector('h3.macro-markers, h4.macro-markers, h3, h4')?.textContent ?? ''
    )
      .replace(/\s+/g, ' ')
      .trim()
    if (time && title) {
      chapters.push({ time, title })
    }
  }
  return {
    videoId: details.videoId,
    title: details.title ?? doc.title,
    channel: details.author ?? '',
    lengthSeconds: Number(details.lengthSeconds ?? 0) || 0,
    description: details.shortDescription ?? '',
    chapters,
    hasCaptions:
      (response?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? []).length > 0
  }
}

/**
 * Reads the transcript from YouTube's own panel. Opens it if needed with a style that keeps open
 * panels off screen, waits for its lines to stop growing, then closes only what it opened.
 */
export async function readTranscriptInGuest(doc: Document): Promise<GuestTranscript> {
  const SEGMENTS = 'transcript-segment-view-model, ytd-transcript-segment-renderer'
  const PANELS = 'ytd-engagement-panel-section-list-renderer'
  const EXPANDED = 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED'
  const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))
  const read = (): { time: string; text: string }[] =>
    Array.from(doc.querySelectorAll(SEGMENTS))
      .map((segment) => ({
        time: (
          segment.querySelector('.ytwTranscriptSegmentViewModelTimestamp, .segment-timestamp')
            ?.textContent ?? ''
        ).trim(),
        text: (
          segment.querySelector('span[role="text"], .segment-text, yt-formatted-string')
            ?.textContent ?? ''
        )
          .replace(/\s+/g, ' ')
          .trim()
      }))
      .filter((line) => line.time && line.text)
  const present = read()
  if (present.length > 0) {
    return { lines: present }
  }
  const button =
    doc.querySelector<HTMLElement>('ytd-video-description-transcript-section-renderer button') ??
    Array.from(doc.querySelectorAll<HTMLElement>('button')).find((candidate) =>
      /transcript/i.test(candidate.getAttribute('aria-label') ?? '')
    )
  if (!button) {
    return { lines: [] }
  }
  const openBefore = new Set(
    Array.from(doc.querySelectorAll(PANELS)).filter(
      (panel) => panel.getAttribute('visibility') === EXPANDED
    )
  )
  const style = doc.createElement('style')
  style.textContent = `${PANELS}[visibility="${EXPANDED}"]{position:fixed!important;left:-30000px!important;top:0!important;width:420px!important;height:600px!important}`
  doc.head.appendChild(style)
  try {
    button.click()
    let count = 0
    let steady = 0
    for (let tick = 0; tick < 48 && steady < 3; tick += 1) {
      await wait(250)
      const next = doc.querySelectorAll(SEGMENTS).length
      steady = next > 0 && next === count ? steady + 1 : 0
      count = next
    }
    return { lines: read() }
  } finally {
    for (const panel of Array.from(doc.querySelectorAll(PANELS))) {
      if (panel.getAttribute('visibility') === EXPANDED && !openBefore.has(panel)) {
        panel
          .querySelector<HTMLElement>('#visibility-button button, button[aria-label="Close"]')
          ?.click()
      }
    }
    // Let the panel close while still off screen.
    await wait(300)
    style.remove()
  }
}

/** True when the page has YouTube's player with a video in it. Cheap. */
export const VIDEO_CHECK_SCRIPT = `(function () {
  try { var p = document.getElementById('movie_player'); var r = p && p.getPlayerResponse && p.getPlayerResponse(); return !!(r && r.videoDetails && r.videoDetails.videoId) } catch (error) { return false }
})()`

export const VIDEO_INFO_SCRIPT = `(function () {
  try { return (${readVideoInfoInGuest.toString()})(document) } catch (error) { return null }
})()`

export const VIDEO_TRANSCRIPT_SCRIPT = `(function () {
  try { return (${readTranscriptInGuest.toString()})(document).catch(function () { return { lines: [] } }) } catch (error) { return { lines: [] } }
})()`

/** [seconds, playing, video id], or null when the player is not there. */
export const VIDEO_CLOCK_SCRIPT = `(function () {
  try { var p = document.getElementById('movie_player'); if (!p || !p.getCurrentTime) { return null } var r = p.getPlayerResponse && p.getPlayerResponse(); return [p.getCurrentTime(), p.getPlayerState && p.getPlayerState() === 1, (r && r.videoDetails && r.videoDetails.videoId) || ''] } catch (error) { return null }
})()`

export function seekVideoScript(seconds: number): string {
  const t = Math.max(0, Math.floor(seconds))
  return `(function () { try { var p = document.getElementById('movie_player'); if (p && p.seekTo) { p.seekTo(${t}, true); return true } var v = document.querySelector('video'); if (v) { v.currentTime = ${t}; return true } } catch (error) {} return false })()`
}

/** The playlist a watch page plays from (step 6): its id, title and videos in order. */
export type GuestPlaylist = {
  listId: string
  title: string
  videos: { videoId: string; title: string }[]
}

export function readPlaylistInGuest(doc: Document): GuestPlaylist | null {
  const listId = new URL(doc.location.href).searchParams.get('list') ?? ''
  const panel = doc.querySelector('ytd-playlist-panel-renderer')
  if (!listId || !panel) {
    return null
  }
  const named = panel.querySelector('#header-description h3, .title, h3')
  const videos: GuestPlaylist['videos'] = []
  for (const item of Array.from(panel.querySelectorAll('ytd-playlist-panel-video-renderer'))) {
    const link = item.querySelector('a[href*="/watch?v="]')
    const href = link instanceof HTMLAnchorElement ? link.href : ''
    const videoId = href ? (new URL(href, doc.location.href).searchParams.get('v') ?? '') : ''
    const title = (item.querySelector('#video-title')?.textContent ?? '').trim()
    if (/^[\w-]{6,20}$/.test(videoId) && !videos.some((known) => known.videoId === videoId)) {
      videos.push({ videoId, title: title.slice(0, 300) })
    }
  }
  return { listId, title: (named?.textContent ?? '').trim().slice(0, 300), videos }
}

export const VIDEO_PLAYLIST_SCRIPT = `(function () {
  try { return (${readPlaylistInGuest.toString()})(document) } catch (error) { return null }
})()`
