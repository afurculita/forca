// Forca fork: how a shape and the agent's plan arrange the reading view (fleet/plans/reading-mode.md,
// step 2). Blocks are moved, folded or hidden; their text is never changed.
import type {
  ReadingOutlineItem,
  ReadingPlan,
  ReadingShape,
  ReadingSummaryItem
} from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingArticle, ReadingBlock } from './reading-article'

export type ReadingRow =
  | { kind: 'block'; block: ReadingBlock; check: boolean }
  | { kind: 'fold'; key: string; label: string; blocks: ReadingBlock[] }

export type ReadingArrangement = {
  shape: ReadingShape
  /** Model text, marked "AI summary"; each bullet links to its blocks. */
  summary: ReadingSummaryItem[]
  outline: ReadingOutlineItem[]
  /** Docs keep the outline on screen; other shapes fold it away under "Contents". */
  outlinePinned: boolean
  /** Blocks drawn first: a thread's answer, a how-to's "You need". */
  lifted: ReadingBlock[]
  rows: ReadingRow[]
  /** Code blocks get a copy button. */
  copyCode: boolean
}

const MAX_LOCAL_OUTLINE = 40

/** The page's own headings, for an outline when the plan gave none. */
function headingOutline(article: ReadingArticle): ReadingOutlineItem[] {
  return article.blocks
    .filter((block) => block.kind === 'heading' && (block.level ?? 2) <= 3)
    .slice(0, MAX_LOCAL_OUTLINE)
    .map((block) => ({ id: block.id, label: block.text.slice(0, 80) }))
}

/**
 * The shape to draw: picked by hand, else the plan's, else the plain local view. A discussion read
 * by a site adapter is a thread at once, without waiting for the plan.
 */
export function shapeToShow(
  plan: ReadingPlan | null,
  shownAs: ReadingShape | undefined,
  article?: Pick<ReadingArticle, 'thread'>
): ReadingShape {
  return shownAs ?? (article?.thread ? 'thread' : (plan?.shape ?? 'plain'))
}

export function arrangeReading(
  article: ReadingArticle,
  plan: ReadingPlan | null,
  shape: ReadingShape
): ReadingArrangement {
  const plain = shape === 'plain'
  const use = plain ? null : plan
  const liftable = shape === 'thread' || shape === 'howto'
  const liftIds = new Set(liftable ? (use?.lift ?? []) : [])
  const hidden = new Set(use?.hide ?? [])
  const checks = new Set(shape === 'howto' ? (use?.checklist ?? []) : [])
  const foldOf = new Map<string, number>()
  use?.fold.forEach((group, index) => group.ids.forEach((id) => foldOf.set(id, index)))

  const lifted: ReadingBlock[] = []
  const rows: ReadingRow[] = []
  const folds = new Map<number, Extract<ReadingRow, { kind: 'fold' }>>()
  for (const block of article.blocks) {
    if (hidden.has(block.id)) {
      continue
    }
    if (liftIds.has(block.id)) {
      lifted.push(block)
      continue
    }
    const foldIndex = foldOf.get(block.id)
    if (foldIndex === undefined) {
      rows.push({ kind: 'block', block, check: checks.has(block.id) })
      continue
    }
    const fold = folds.get(foldIndex)
    if (fold) {
      fold.blocks.push(block)
      continue
    }
    // The fold sits where its first block was.
    const next: Extract<ReadingRow, { kind: 'fold' }> = {
      kind: 'fold',
      key: `fold-${foldIndex}`,
      label: use?.fold[foldIndex]?.label ?? '',
      blocks: [block]
    }
    folds.set(foldIndex, next)
    rows.push(next)
  }

  const planOutline = use?.outline ?? []
  const outline =
    planOutline.length > 0
      ? planOutline
      : shape === 'article' || shape === 'docs'
        ? headingOutline(article)
        : []
  return {
    shape,
    summary: use?.summary ?? [],
    outline: outline.length >= 2 ? outline : [],
    outlinePinned: shape === 'docs',
    lifted,
    rows,
    copyCode: shape === 'docs'
  }
}
