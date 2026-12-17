// Forca fork: the video panel's data, checked from what the page gave (fleet/plans/youtube.md,
// step 1). Pure: guest data in, panel data out.
import type { VideoChapter } from '../../../../shared/fleet/video/video-time'
import type { VideoLine } from '../../../../shared/fleet/video/video-summary'

export {
  toVideoInfo,
  toVideoLines,
  type VideoInfo
} from '../../../../shared/fleet/video/video-guest-read'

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
