// Forca fork: lets parts outside a reading view scroll it to a block, such as a section link in a
// ✦ Ask answer (fleet/plans/wikipedia.md, step 4). Each open view registers its own jump.
const jumps = new Map<string, (blockId: string) => void>()

export function registerReadingJump(pageId: string, jump: (blockId: string) => void): () => void {
  jumps.set(pageId, jump)
  return () => {
    if (jumps.get(pageId) === jump) {
      jumps.delete(pageId)
    }
  }
}

/** Scrolls the page's reading view to the block; false when no view is open for the page. */
export function jumpInReading(pageId: string, blockId: string): boolean {
  const jump = jumps.get(pageId)
  if (!jump) {
    return false
  }
  jump(blockId)
  return true
}
