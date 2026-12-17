// Forca fork: what a YouTube page gave about its video, checked (fleet/plans/youtube.md, steps 1
// and 6). Pure, so the panel and the main process's hidden reader check pages the same way.
import { chaptersFromDescription, parseVideoTime, type VideoChapter } from './video-time'
import type { VideoLine } from './video-summary'
import type { GuestTranscript, GuestVideoInfo } from './video-guest-scripts'

export type VideoInfo = {
  videoId: string
  title: string
  channel: string
  lengthSeconds: number
  description: string
  /** The video's own chapters (page list, else the description); empty when it has none. */
  chapters: VideoChapter[]
  hasCaptions: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function pageChapters(value: unknown): VideoChapter[] {
  if (!Array.isArray(value)) {
    return []
  }
  const chapters: VideoChapter[] = []
  for (const item of value as unknown[]) {
    const start = isRecord(item) ? parseVideoTime(text(item.time, 20)) : null
    const title = isRecord(item) ? text(item.title, 120).trim() : ''
    if (start !== null && title && start > (chapters.at(-1)?.start ?? -1)) {
      chapters.push({ start, title })
    }
  }
  return chapters.length >= 2 ? chapters : []
}

/** The page's answer as video facts, or null when it is not one. */
export function toVideoInfo(raw: unknown): VideoInfo | null {
  if (!isRecord(raw)) {
    return null
  }
  const guest = raw as Partial<Record<keyof GuestVideoInfo, unknown>>
  const videoId = text(guest.videoId, 40)
  if (!/^[\w-]{6,20}$/.test(videoId)) {
    return null
  }
  const description = text(guest.description, 20_000)
  const fromPage = pageChapters(guest.chapters)
  const length = typeof guest.lengthSeconds === 'number' ? guest.lengthSeconds : 0
  return {
    videoId,
    title: text(guest.title, 500),
    channel: text(guest.channel, 200),
    lengthSeconds: Number.isFinite(length) && length > 0 ? Math.floor(length) : 0,
    description,
    chapters: fromPage.length > 0 ? fromPage : chaptersFromDescription(description),
    hasCaptions: guest.hasCaptions === true
  }
}

/** The page's transcript as lines in time order; repeats and blank lines are dropped. */
export function toVideoLines(raw: unknown): VideoLine[] {
  const lines = isRecord(raw) && Array.isArray(raw.lines) ? (raw.lines as unknown[]) : []
  const out: VideoLine[] = []
  for (const item of lines) {
    const line = item as Partial<GuestTranscript['lines'][number]>
    const t = parseVideoTime(text(line.time, 20))
    const said = text(line.text, 1000).replace(/\s+/g, ' ').trim()
    const last = out.at(-1)
    if (t === null || !said || (last && last.t === t && last.text === said)) {
      continue
    }
    out.push({ t, text: said })
  }
  return out.sort((a, b) => a.t - b.t)
}
