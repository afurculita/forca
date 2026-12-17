// Forca fork: video addresses, times and chapters from a description (fleet/plans/youtube.md).
// Pure, so the renderer, main and tests share one reading of them.

export type VideoChapter = { start: number; title: string }

/**
 * The video id of a watch page, or null. Any host is accepted (the page check confirms it is a
 * video player), so the e2e fixture served from 127.0.0.1 counts too.
 */
export function videoIdFromUrl(url: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (!/^https?:$/.test(parsed.protocol) || parsed.pathname !== '/watch') {
    return null
  }
  const id = parsed.searchParams.get('v') ?? ''
  return /^[\w-]{6,20}$/.test(id) ? id : null
}

/** `m:ss`, or `h:mm:ss` from one hour on. */
export function formatVideoTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** Seconds from `m:ss` or `h:mm:ss`, or null. */
export function parseVideoTime(text: string): number | null {
  const match = /^\s*(?:(\d{1,2}):)?(\d{1,3}):(\d{2})\s*$/.exec(text)
  if (!match) {
    return null
  }
  const [, h = '0', m = '0', s = '0'] = match
  if (Number(s) > 59 || (match[1] !== undefined && Number(m) > 59)) {
    return null
  }
  return Number(h) * 3600 + Number(m) * 60 + Number(s)
}

/** A link that opens the video at `seconds`, for notes and exports. */
export function videoTimeLink(videoId: string, seconds: number): string {
  return `https://youtu.be/${encodeURIComponent(videoId)}?t=${Math.max(0, Math.floor(seconds))}`
}

const CHAPTER_LINE = /^\s*[[(]?((?:\d{1,2}:)?\d{1,3}:\d{2})[\])]?\s*[-\u2013\u2014:|.]*\s*(.+?)\s*$/

/**
 * Chapters written in a description, by YouTube's own rule: at least three lines that start with a
 * time, the first at 0:00, each later than the one before. Anything else gives an empty list.
 */
export function chaptersFromDescription(description: string): VideoChapter[] {
  const chapters: VideoChapter[] = []
  for (const line of description.split('\n')) {
    const match = CHAPTER_LINE.exec(line)
    const start = match ? parseVideoTime(match[1] ?? '') : null
    const title = match?.[2]?.trim() ?? ''
    if (start === null || !title) {
      continue
    }
    const last = chapters.at(-1)
    if (last && start <= last.start) {
      return []
    }
    chapters.push({ start, title: title.slice(0, 120) })
  }
  return chapters.length >= 3 && chapters[0]?.start === 0 ? chapters : []
}

/** Index of the chapter playing at `seconds`, or -1. */
export function chapterAt(chapters: readonly VideoChapter[], seconds: number): number {
  let found = -1
  for (let index = 0; index < chapters.length; index += 1) {
    if ((chapters[index]?.start ?? Infinity) <= seconds) {
      found = index
    }
  }
  return found
}
