// Forca fork: keeps the line being read still while the agent's layout comes in
// (fleet/plans/reading-mode.md, step 2). Before the layout changes, the view notes the block at
// the top of its screen and how far down it sits; after, it scrolls so that block sits there again.
import { AT_START_PX } from './reading-math'

export type ReadingAnchor = { id: string; offset: number }

const BLOCK = '[data-reading-block]'

/** Drawn on screen: not hidden, and not inside a closed fold. */
function isShown(node: HTMLElement): boolean {
  return node.getClientRects().length > 0
}

/** In the text, not moved up into a shape's top parts (a price card, a comparison table). */
function inText(node: HTMLElement): boolean {
  return node.closest('[data-reading-top]') === null
}

function blockNode(scroller: HTMLElement, id: string): HTMLElement | null {
  return scroller.querySelector<HTMLElement>(`[data-reading-block="${CSS.escape(id)}"]`)
}

/** Where a block starts in the view's scrolled content, or Infinity when it is not drawn. */
export function blockTopIn(scroller: HTMLElement, id: string): number {
  const node = blockNode(scroller, id)
  if (!node || !isShown(node)) {
    return Number.POSITIVE_INFINITY
  }
  return (
    node.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
  )
}

/** The block at the top of the screen and its offset; null at the start, where nothing moves. */
export function readAnchor(scroller: HTMLElement): ReadingAnchor | null {
  if (scroller.scrollTop <= AT_START_PX) {
    return null
  }
  const top = scroller.getBoundingClientRect().top
  for (const node of scroller.querySelectorAll<HTMLElement>(BLOCK)) {
    const rect = node.getBoundingClientRect()
    const id = node.dataset.readingBlock
    if (id && rect.height > 0 && rect.bottom > top + 1 && inText(node)) {
      return { id, offset: rect.top - top }
    }
  }
  return null
}

/**
 * Scrolls so the anchor block sits at its old offset. When the layout hid, folded or moved it up,
 * the next drawn block in page order takes its place.
 */
export function restoreAnchor(
  scroller: HTMLElement,
  anchor: ReadingAnchor,
  pageOrder: readonly string[]
): void {
  const start = Math.max(0, pageOrder.indexOf(anchor.id))
  const top = scroller.getBoundingClientRect().top
  for (const id of pageOrder.slice(start)) {
    const node = blockNode(scroller, id)
    if (node && isShown(node) && inText(node)) {
      scroller.scrollTop += node.getBoundingClientRect().top - top - anchor.offset
      return
    }
  }
}

/** Opens the fold around a block, if any, and scrolls the block to the reading line. */
/** How far off the reading line a jump may end before it is put right. */
const SETTLE_SLACK_PX = 24
/** A smooth scroll that never says it ended is checked after this long. */
const SETTLE_WAIT_MS = 1500

/**
 * A smooth scroll stops short when the text above grows while it runs (a picture loading): the
 * browser keeps the visible line still, and that cancels the scroll. When the scroll ends, a block
 * that is not at the reading line goes there at once. A reader who scrolls, clicks or types in the
 * meantime keeps their own place.
 */
function settleOn(scroller: HTMLElement, id: string, readLine: number): void {
  let timer = 0
  const stop = (): void => {
    window.clearTimeout(timer)
    scroller.removeEventListener('scrollend', check)
    for (const type of ['wheel', 'pointerdown', 'keydown', 'touchstart']) {
      scroller.removeEventListener(type, stop, true)
    }
  }
  function check(): void {
    stop()
    const top = blockTopIn(scroller, id)
    if (!Number.isFinite(top)) {
      return
    }
    const end = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
    const want = Math.min(end, Math.max(0, top - readLine))
    if (Math.abs(scroller.scrollTop - want) > SETTLE_SLACK_PX) {
      scroller.scrollTo({ top: want, behavior: 'auto' })
    }
  }
  scroller.addEventListener('scrollend', check)
  for (const type of ['wheel', 'pointerdown', 'keydown', 'touchstart']) {
    scroller.addEventListener(type, stop, true)
  }
  timer = window.setTimeout(check, SETTLE_WAIT_MS)
}

export function revealBlock(scroller: HTMLElement, id: string, readLine: number): void {
  const node = blockNode(scroller, id)
  if (!node) {
    return
  }
  // Open every fold and folded branch around it, outermost too.
  for (
    let fold = node.closest('details');
    fold;
    fold = fold.parentElement?.closest('details') ?? null
  ) {
    fold.open = true
  }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  scroller.scrollTo({
    top: Math.max(0, blockTopIn(scroller, id) - readLine),
    behavior: reduce ? 'auto' : 'smooth'
  })
  settleOn(scroller, id, readLine)
  node.removeAttribute('data-reading-flash')
  // Restart the highlight even when the same block is picked twice.
  void node.offsetWidth
  node.setAttribute('data-reading-flash', '')
}

/**
 * Runs a change that folds or opens part of the view, and scrolls so `node` stays where it was on
 * screen. A node that was above the screen comes to the reading line instead.
 */
export function keepInPlace(node: HTMLElement, change: () => void, readLine: number): void {
  const scroller = node.closest<HTMLElement>('[data-reading-scroller]')
  if (!scroller) {
    change()
    return
  }
  const top = scroller.getBoundingClientRect().top
  const before = node.getBoundingClientRect().top - top
  change()
  const after = node.getBoundingClientRect().top - top
  scroller.scrollTop += after - (before < 0 ? readLine : before)
}
