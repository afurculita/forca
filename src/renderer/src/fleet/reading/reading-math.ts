// Forca fork: the reading view's numbers: which block is being read, how far along, and time left
// (fleet/plans/reading-mode.md, step 1).

export const WORDS_PER_MINUTE = 230

/** The line, in px below the view's top edge, that counts as "being read". */
export const READ_LINE_PX = 32

/** Scroll tops within this many px of the start count as "at the start". */
export const AT_START_PX = 24

/**
 * The block being read at scroll position `y`: the one that starts lowest while still at or above
 * `y`. Tops need not be sorted (floated layouts). -1 when every block starts below `y`.
 */
export function blockIndexAt(tops: readonly number[], y: number): number {
  let best = -1
  for (let index = 0; index < tops.length; index++) {
    const top = tops[index] ?? 0
    if (top <= y + 1 && (best < 0 || top > (tops[best] ?? 0))) {
      best = index
    }
  }
  return best
}

/** Whole minutes to read this many words; at least 1. */
export function readMinutes(words: number): number {
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}

/** How far the view is scrolled, 0 to 1. A view that does not scroll is fully read. */
export function readingProgress(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number
): number {
  const range = scrollHeight - clientHeight
  if (range <= 1) {
    return 1
  }
  return Math.min(1, Math.max(0, scrollTop / range))
}

/** Whole minutes left at this progress; 0 once read. */
export function minutesLeft(words: number, progress: number): number {
  if (progress >= 0.995) {
    return 0
  }
  return Math.max(1, Math.ceil((words * (1 - progress)) / WORDS_PER_MINUTE))
}

/**
 * Where to put the page when leaving: the original top of the block at the view's reading line
 * (`readLine` px below its top edge), or 0 while the view is at its start (the title is showing).
 */
export function pageScrollForView(
  blockTops: readonly number[],
  viewOffsets: readonly number[],
  viewScrollTop: number,
  readLine = 0
): number {
  if (viewScrollTop <= AT_START_PX) {
    return 0
  }
  const index = blockIndexAt(viewOffsets, viewScrollTop + readLine)
  return index < 0 ? 0 : Math.max(0, Math.round(blockTops[index] ?? 0))
}

/** The block to show first when opening, or -1 to start at the title. */
export function viewBlockForPage(blockTops: readonly number[], pageScrollY: number): number {
  return pageScrollY <= AT_START_PX ? -1 : blockIndexAt(blockTops, pageScrollY)
}
