// Forca fork: checks the model's video summary (fleet/plans/youtube.md, step 2). The reply is not
// trusted: times outside the video are dropped, text is cut short, lists are kept in time order,
// and a reply that is not a summary gives null.
import type { VideoChapter } from './video-time'
import type { VideoPoint, VideoSection, VideoSummary } from './video-summary'

// As many as summaryShape asks for on the longest videos.
const MAX_POINTS = 24
const MAX_SECTIONS = 20
const MAX_CHAPTERS = 30
const TEXT_CHARS = 400
const SHORT_CHARS = 900
const LABEL_CHARS = 120

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function line(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

/** The first JSON object in the reply, past any code fence or words around it. */
export function firstJsonObject(raw: string): unknown {
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start === -1 || end <= start) {
    return null
  }
  try {
    return JSON.parse(raw.slice(start, end + 1))
  } catch {
    return null
  }
}

function time(value: unknown, length: number): number | null {
  const t =
    typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN
  // A few seconds past the end is allowed: lengths are rounded.
  return Number.isFinite(t) && t >= 0 && t <= length + 5 ? Math.floor(t) : null
}

function timed<T extends { t: number }>(
  value: unknown,
  max: number,
  read: (item: Record<string, unknown>, t: number) => T | null,
  length: number
): T[] {
  if (!Array.isArray(value)) {
    return []
  }
  const items: T[] = []
  for (const item of value) {
    const t = isRecord(item) ? time(item.t, length) : null
    const parsed = t === null || !isRecord(item) ? null : read(item, t)
    if (parsed) {
      items.push(parsed)
    }
  }
  return items.sort((a, b) => a.t - b.t).slice(0, max)
}

function chapters(value: unknown, length: number): VideoChapter[] {
  const list = timed(
    value,
    MAX_CHAPTERS,
    (item, t) => {
      const title = line(item.title, LABEL_CHARS)
      return title ? { t, title } : null
    },
    length
  )
  const unique = list.filter((item, index) => index === 0 || item.t > (list[index - 1]?.t ?? -1))
  // Chapters must start at the beginning and be at least three, like YouTube's own.
  if (unique.length < 3 || (unique[0]?.t ?? 1) > 5) {
    return []
  }
  return unique.map((item, index) => ({ start: index === 0 ? 0 : item.t, title: item.title }))
}

/** The summary in the reply, or null. `length` is the video's length in seconds. */
export function parseVideoSummary(raw: string, length: number): VideoSummary | null {
  const json = firstJsonObject(raw)
  if (!isRecord(json)) {
    return null
  }
  const points = timed<VideoPoint>(
    json.points,
    MAX_POINTS,
    (item, t) => {
      const text = line(item.text, TEXT_CHARS)
      return text ? { t, text } : null
    },
    length
  )
  const sections = timed<VideoSection>(
    json.sections,
    MAX_SECTIONS,
    (item, t) => {
      const heading = line(item.heading, LABEL_CHARS)
      const text = line(item.text, TEXT_CHARS)
      return heading || text ? { t, heading, text } : null
    },
    length
  )
  const short = line(json.short, SHORT_CHARS)
  if (!short && points.length === 0) {
    return null
  }
  return {
    title: line(json.title, LABEL_CHARS),
    short,
    points,
    sections,
    chapters: chapters(json.chapters, length)
  }
}
