// Forca fork: the video panel's data, checked from what the page gave (fleet/plans/youtube.md,
// step 1). Pure: guest data in, panel data out.
import {
  chaptersFromDescription,
  parseVideoTime,
  type VideoChapter
} from '../../../../shared/fleet/video/video-time'
import type { VideoLine } from '../../../../shared/fleet/video/video-summary'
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

/** Index of the line being said at `seconds`, or -1 before the first line. */
export function lineAt(lines: readonly VideoLine[], seconds: number): number {
  let low = 0
  let high = lines.length - 1
  let found = -1
  while (low <= high) {
    const middle = (low + high) >> 1
    if ((lines[middle]?.t ?? Infinity) <= seconds) {
      found = middle
      low = middle + 1
    } else {
      high = middle - 1
    }
  }
  return found
}

export type TranscriptGroup = { chapter: VideoChapter | null; from: number; to: number }

/** Lines grouped under the chapter they fall in: index ranges, `to` exclusive. */
export function groupByChapter(
  lines: readonly VideoLine[],
  chapters: readonly VideoChapter[]
): TranscriptGroup[] {
  if (chapters.length === 0) {
    return lines.length > 0 ? [{ chapter: null, from: 0, to: lines.length }] : []
  }
  const groups: TranscriptGroup[] = []
  let index = 0
  chapters.forEach((chapter, at) => {
    const end = chapters[at + 1]?.start ?? Infinity
    const from = index
    while (index < lines.length && (lines[index]?.t ?? Infinity) < end) {
      index += 1
    }
    if (index > from) {
      groups.push({ chapter, from, to: index })
    }
  })
  return groups
}

/** Indexes of the lines holding every word of `query`, any case. */
export function searchLines(lines: readonly VideoLine[], query: string): number[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) {
    return []
  }
  const hits: number[] = []
  lines.forEach((line, index) => {
    const said = line.text.toLowerCase()
    if (words.every((word) => said.includes(word))) {
      hits.push(index)
    }
  })
  return hits
}
