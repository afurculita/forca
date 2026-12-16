// Forca fork: how a shape and the agent's plan arrange the reading view (fleet/plans/reading-mode.md,
// steps 2 and 3). Blocks are moved, folded or hidden; their text is never changed.
import type {
  ReadingOutlineItem,
  ReadingPlan,
  ReadingShape,
  ReadingSummaryItem
} from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingArticle, ReadingBlock } from './reading-article'
import { layoutShape, type ReadingFoldHint, type ReadingShapeTop } from './reading-shapes'

export type ReadingRow =
  | { kind: 'block'; block: ReadingBlock; check: boolean; pull?: boolean }
  | { kind: 'fold'; key: string; label: string; blocks: ReadingBlock[]; hint?: ReadingFoldHint }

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
  /** Product, paper and news: their parts above the text. */
  top: ReadingShapeTop | null
}

type FoldRow = Extract<ReadingRow, { kind: 'fold' }>

/** Shapes whose outline is the page's own headings when the plan gives none. */
const HEADING_OUTLINE = new Set<ReadingShape>(['article', 'docs', 'paper', 'wiki'])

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
  article?: Pick<ReadingArticle, 'thread' | 'wiki'>
): ReadingShape {
  // A wiki article is a wiki at once too (fleet/plans/wikipedia.md, step 2).
  const known = article?.thread ? 'thread' : article?.wiki ? 'wiki' : null
  return shownAs ?? known ?? plan?.shape ?? 'plain'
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

  const taken = new Set([...liftIds, ...hidden, ...foldOf.keys()])
  const layout = layoutShape(article, use, shape, taken)

  const lifted: ReadingBlock[] = []
  const rows: ReadingRow[] = []
  const folds = new Map<string, FoldRow>()
  // The fold sits where its first block was.
  const addToFold = (key: string, block: ReadingBlock, make: () => Omit<FoldRow, 'blocks'>) => {
    const fold = folds.get(key)
    if (fold) {
      fold.blocks.push(block)
      return
    }
    const next: FoldRow = { ...make(), blocks: [block] }
    folds.set(key, next)
    rows.push(next)
  }
  for (const block of article.blocks) {
    if (hidden.has(block.id) || layout.moved.has(block.id)) {
      continue
    }
    if (liftIds.has(block.id)) {
      lifted.push(block)
      continue
    }
    const foldIndex = foldOf.get(block.id)
    const local = layout.folds.get(block.id)
    if (foldIndex !== undefined) {
      const key = `fold-${foldIndex}`
      addToFold(key, block, () => ({
        kind: 'fold',
        key,
        label: use?.fold[foldIndex]?.label ?? ''
      }))
    } else if (local) {
      addToFold(local.key, block, () => ({ kind: 'fold', ...local }))
    } else {
      const pull = layout.pull.has(block.id)
      rows.push({ kind: 'block', block, check: checks.has(block.id), ...(pull ? { pull } : {}) })
    }
  }

  // A block moved up into the shape's top parts is not a place in the text to go to.
  const planOutline = (use?.outline ?? []).filter((item) => !layout.moved.has(item.id))
  const outline =
    planOutline.length > 0
      ? planOutline
      : HEADING_OUTLINE.has(shape) || article.wiki !== undefined
        ? headingOutline(article)
        : []
  const top = layout.top
  // The abstract and the key facts say what a summary would; one is enough.
  const ownSummary =
    (top?.kind === 'paper' && top.abstract.length > 0) ||
    (top?.kind === 'news' && top.facts.length > 0)
  return {
    shape,
    summary: ownSummary ? [] : (use?.summary ?? []),
    outline: outline.length >= 2 ? outline : [],
    // A wiki article is long and made of sections: its contents stay on screen too.
    outlinePinned: shape === 'docs' || shape === 'paper' || article.wiki !== undefined,
    lifted,
    rows,
    copyCode: shape === 'docs',
    top
  }
}
