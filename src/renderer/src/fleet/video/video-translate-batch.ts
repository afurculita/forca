// Forca fork: which transcript lines to translate next (fleet/plans/youtube.md, step 5). Pure.
import { VIDEO_TRANSLATE_BATCH } from '../../../../shared/fleet/video/video-translate'

/** Lines before and after the one playing that should be translated. */
const BEHIND = 5
const AHEAD = 60

export type TranslationEntry = {
  texts: Record<number, string>
  failed: Record<number, true>
  busy: boolean
}

type Entry = TranslationEntry

/** The first run of lines near `anchor` with no translation yet: [start, end), or null. */
export function nextBatch(
  entry: Entry,
  count: number,
  anchor: number
): { start: number; end: number } | null {
  const open = (index: number) => entry.texts[index] === undefined && !entry.failed[index]
  const from = Math.max(0, anchor - BEHIND)
  const to = Math.min(count, anchor + AHEAD)
  let start = from
  while (start < to && !open(start)) {
    start += 1
  }
  if (start >= to) {
    return null
  }
  let end = start
  while (end < count && end - start < VIDEO_TRANSLATE_BATCH && open(end)) {
    end += 1
  }
  return { start, end }
}
