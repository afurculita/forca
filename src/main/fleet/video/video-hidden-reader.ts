// Forca fork: reads a YouTube video in a hidden page (fleet/plans/youtube.md, step 6), for the
// ⌥-hover card and the playlist summary. The page opens in the same browser session as the page
// that asked (same sign-in and consent), muted, with autoplay off so nothing plays, and is read
// with the same page scripts the video panel uses. Only on demand, at most two at a time, and kept
// for this run by video id.
import { BrowserWindow, session } from 'electron'
import {
  VIDEO_CHECK_SCRIPT,
  VIDEO_INFO_SCRIPT,
  VIDEO_TRANSCRIPT_SCRIPT
} from '../../../shared/fleet/video/video-guest-scripts'
import { toVideoInfo, toVideoLines } from '../../../shared/fleet/video/video-guest-read'
import type { VideoHiddenReply } from '../../../shared/fleet/video/video-playlist'

/** Only Forca's own browser sessions; never the app's or another tool's. */
const PARTITION = /^persist:orca-browser(?:-[\w-]{1,120})?$/
const VIDEO_ID = /^[\w-]{6,20}$/
const LOAD_TIMEOUT_MS = 25_000
const PLAYER_WAIT_MS = 12_000
const TRANSCRIPT_TIMEOUT_MS = 20_000
/** How long an empty transcript read is tried again while the page finishes building. */
const TRANSCRIPT_RETRY_MS = 10_000
const MAX_AT_ONCE = 2
const MAX_KEPT = 200

const kept = new Map<string, VideoHiddenReply>()
const running = new Map<string, Promise<VideoHiddenReply>>()
let open = 0
const waiting: (() => void)[] = []

/** The e2e test points this at its own pages. */
function watchUrl(videoId: string): string {
  const override = process.env.FORCA_YOUTUBE_URL
  const base =
    override && /^https?:\/\//.test(override)
      ? override.replace(/\/+$/, '')
      : 'https://www.youtube.com'
  return `${base}/watch?v=${videoId}`
}

async function slot(): Promise<() => void> {
  if (open >= MAX_AT_ONCE) {
    await new Promise<void>((resolve) => waiting.push(resolve))
  }
  open += 1
  return () => {
    open -= 1
    waiting.shift()?.()
  }
}

function within<T>(work: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    work.catch(() => fallback),
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms))
  ])
}

async function read(partition: string, videoId: string): Promise<VideoHiddenReply> {
  const release = await slot()
  const browserSession = session.fromPartition(partition)
  const window = new BrowserWindow({
    show: false,
    width: 1280,
    height: 900,
    webPreferences: {
      partition,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      // Nothing plays: a video that does not start is not watched.
      autoplayPolicy: 'document-user-activation-required'
    }
  })
  const page = window.webContents
  try {
    page.setAudioMuted(true)
    page.setUserAgent(browserSession.getUserAgent())
    page.setWindowOpenHandler(() => ({ action: 'deny' }))
    const run = (script: string, ms: number): Promise<unknown> =>
      within(page.executeJavaScript(script, false) as Promise<unknown>, ms, null)
    await within(page.loadURL(watchUrl(videoId)), LOAD_TIMEOUT_MS, undefined)
    const until = Date.now() + PLAYER_WAIT_MS
    while (Date.now() < until && (await run(VIDEO_CHECK_SCRIPT, 3000)) !== true) {
      await new Promise((resolve) => setTimeout(resolve, 400))
    }
    await run(
      `(function () { var v = document.querySelector('video'); if (v) { v.pause() } })()`,
      2000
    )
    const info = toVideoInfo(await run(VIDEO_INFO_SCRIPT, 3000))
    if (!info || info.videoId !== videoId) {
      return { video: null }
    }
    // The player is ready before YouTube builds the description, where "Show transcript" lives,
    // so an empty read is tried again for a while.
    let lines: ReturnType<typeof toVideoLines> = []
    const transcriptUntil = Date.now() + TRANSCRIPT_RETRY_MS
    while (info.hasCaptions) {
      lines = toVideoLines(await run(VIDEO_TRANSCRIPT_SCRIPT, TRANSCRIPT_TIMEOUT_MS))
      if (lines.length > 0 || Date.now() > transcriptUntil) {
        break
      }
      await new Promise((resolve) => setTimeout(resolve, 600))
    }
    return { video: { info, lines } }
  } catch {
    return { video: null }
  } finally {
    window.destroy()
    release()
  }
}

export function readVideoHidden(partition: string, videoId: string): Promise<VideoHiddenReply> {
  if (!PARTITION.test(partition) || !VIDEO_ID.test(videoId)) {
    return Promise.resolve({ video: null })
  }
  const known = kept.get(videoId)
  if (known) {
    return Promise.resolve(known)
  }
  let call = running.get(videoId)
  if (!call) {
    call = read(partition, videoId)
      .then((reply) => {
        // A captioned video that came back without lines is tried again next time.
        if (reply.video && (reply.video.lines.length > 0 || !reply.video.info.hasCaptions)) {
          if (kept.size >= MAX_KEPT) {
            kept.delete(kept.keys().next().value ?? '')
          }
          kept.set(videoId, reply)
        }
        return reply
      })
      .finally(() => running.delete(videoId))
    running.set(videoId, call)
  }
  return call
}
