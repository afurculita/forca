// Forca fork: the product, paper and news shapes of the reading view (fleet/plans/reading-mode.md,
// step 3). The plan points at blocks; where it says nothing, a small local rule fills in, so
// "Show as" works without a plan too. Blocks are moved, folded or restyled; their text never changes.
import type {
  ReadingGlossaryItem,
  ReadingPlan,
  ReadingQuestion,
  ReadingShape,
  ReadingSummaryItem,
  ReadingTimelineItem
} from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingArticle, ReadingBlock } from './reading-article'

export type ReadingPriceRow = { block: ReadingBlock; notes: ReadingBlock[] }
export type ReadingProductTop = {
  kind: 'product'
  glance: ReadingBlock[]
  prices: ReadingPriceRow[]
  pros: ReadingBlock[]
  table: ReadingBlock | null
}
export type ReadingPaperTop = {
  kind: 'paper'
  abstract: ReadingBlock[]
  /** Shown again under the abstract; the blocks stay in place in the text. */
  keyResult: ReadingBlock[]
  figures: ReadingBlock[]
  glossary: ReadingGlossaryItem[]
}
/** A timeline entry, with the start of its block for when the model gave a date only. */
export type ReadingTimelineEntry = ReadingTimelineItem & { source: string }
export type ReadingNewsTop = {
  kind: 'news'
  facts: ReadingSummaryItem[]
  timeline: ReadingTimelineEntry[]
}
/** A wiki article's AI parts (fleet/plans/wikipedia.md, step 2): top questions and a timeline. */
export type ReadingWikiShapeTop = {
  kind: 'wiki'
  questions: ReadingQuestion[]
  timeline: ReadingTimelineEntry[]
}
export type ReadingShapeTop =
  | ReadingProductTop
  | ReadingPaperTop
  | ReadingNewsTop
  | ReadingWikiShapeTop

/** What a fold the shape adds by itself holds, for its label when the page gives none. */
export type ReadingFoldHint = 'specs' | 'references' | 'appendix'
export type ReadingLocalFold = { key: string; label: string; hint: ReadingFoldHint }

export type ReadingShapeLayout = {
  top: ReadingShapeTop | null
  /** Blocks drawn in the top parts instead of in the text. */
  moved: ReadonlySet<string>
  /** Folds the shape adds for blocks the plan left alone: other spec tables, references. */
  folds: ReadonlyMap<string, ReadingLocalFold>
  /** Blocks drawn as pull quotes where they are. */
  pull: ReadonlySet<string>
}

const EMPTY: ReadingShapeLayout = { top: null, moved: new Set(), folds: new Map(), pull: new Set() }

const PRICE =
  /(?:[$€£¥₹]\s?\d|\d[\d.,]*\s?(?:[$€£¥₹]|lei|kr|zł|USD|EUR|GBP|CHF|RON|CAD|AUD)(?![\p{L}]))/u
const PRICE_MAX_CHARS = 90
const NOTE_MAX_CHARS = 320
/** A footnote mark at the end of a price, like "$999*" or "€12/mo†". */
const MARK = /([*†‡§]+|[¹²³⁴⁵⁶⁷⁸⁹]+)\s*$/u
const PROS = /\b(pros|cons|advantages|disadvantages|what we like|what we don'?t like)\b/i
const ABSTRACT = /^abstract\b[\s.:—-]*/i
const REFERENCES = /^(?:[\d.]+\s*)?(references|bibliography|works cited|literature cited)\b/i
const APPENDIX = /^(?:(?:[A-Z]|\d+)[.:]?\s+)?(appendix|appendices|supplementary)/i
const PULL_MAX_CHARS = 320
const MAX_LOCAL_PRICES = 2
const MAX_PULL = 3

type Free = (block: ReadingBlock) => boolean

function pick(
  byId: ReadonlyMap<string, ReadingBlock>,
  ids: readonly string[] = []
): ReadingBlock[] {
  return ids.flatMap((id) => {
    const block = byId.get(id)
    return block ? [block] : []
  })
}

/** The table with the most cells: on a product page, the one that compares the most. */
function biggestTable(blocks: readonly ReadingBlock[], free: Free): ReadingBlock | null {
  let best: ReadingBlock | null = null
  let bestCells = 0
  for (const block of blocks) {
    const rows = block.rows ?? []
    const columns = Math.max(0, ...rows.map((row) => row.length))
    const cells = rows.length * columns
    if (block.kind === 'table' && free(block) && rows.length >= 2 && columns >= 2) {
      if (cells > bestCells) {
        best = block
        bestCells = cells
      }
    }
  }
  return best
}

/** Short blocks with a price in them, each with the fine print that carries its footnote mark. */
function localPrices(blocks: readonly ReadingBlock[], free: Free): ReadingPriceRow[] {
  const prices = blocks
    .filter(
      (block) =>
        (block.kind === 'para' || block.kind === 'heading') &&
        free(block) &&
        block.text.length <= PRICE_MAX_CHARS &&
        PRICE.test(block.text)
    )
    .slice(0, MAX_LOCAL_PRICES)
  const used = new Set(prices.map((block) => block.id))
  return prices.map((block) => {
    const mark = MARK.exec(block.text)?.[1]
    const notes = mark
      ? blocks.filter((note) => {
          const text = note.text.trimStart()
          const fits =
            note.kind === 'para' && free(note) && !used.has(note.id) && text.startsWith(mark)
          // "*" must not take the "**" note.
          return fits && text.length <= NOTE_MAX_CHARS && text[mark.length] !== mark[0]
        })
      : []
    notes.forEach((note) => used.add(note.id))
    return { block, notes }
  })
}

/** "Pros" and "Cons" headings with the list under each. */
function localPros(blocks: readonly ReadingBlock[], free: Free): ReadingBlock[] {
  const out: ReadingBlock[] = []
  blocks.forEach((block, index) => {
    const next = blocks[index + 1]
    if (block.kind === 'heading' && PROS.test(block.text) && next?.kind === 'list') {
      if (free(block) && free(next)) {
        out.push(block, next)
      }
    }
  })
  return out.slice(0, 8)
}

/** A heading's section: the heading and the blocks up to the next heading as high as it. */
function section(blocks: readonly ReadingBlock[], start: number): ReadingBlock[] {
  const level = blocks[start]?.level ?? 2
  const end = blocks.findIndex(
    (block, index) => index > start && block.kind === 'heading' && (block.level ?? 2) <= level
  )
  return blocks.slice(start, end === -1 ? undefined : end)
}

/** The page's own "Abstract" heading: the abstract box has its own label, so it is not drawn. */
export function isAbstractLabel(block: ReadingBlock): boolean {
  return block.kind === 'heading' && ABSTRACT.test(block.text) && block.text.length < 40
}

/** A paragraph that opens with "Abstract", like "Abstract: We show ...". */
export function startsWithAbstract(block: ReadingBlock): boolean {
  return block.kind !== 'heading' && ABSTRACT.test(block.text)
}

function localAbstract(blocks: readonly ReadingBlock[], free: Free): ReadingBlock[] {
  const head = blocks.findIndex(isAbstractLabel)
  if (head !== -1) {
    return section(blocks, head)
      .slice(0, 4)
      .filter((block) => block.kind !== 'figure' && free(block))
  }
  const lead = blocks
    .slice(0, 12)
    .find((block) => (block.kind === 'para' || block.kind === 'quote') && ABSTRACT.test(block.text))
  return lead && free(lead) ? [lead] : []
}

function productLayout(article: ReadingArticle, plan: ReadingPlan | null, free: Free) {
  const { blocks } = article
  const byId = new Map(blocks.map((block) => [block.id, block]))
  const moved = new Set<string>()
  const open: Free = (block) => free(block) && !moved.has(block.id)
  const keep = (list: readonly ReadingBlock[]): void => list.forEach((b) => moved.add(b.id))
  const table = plan?.table ? (byId.get(plan.table) ?? null) : biggestTable(blocks, open)
  if (table) {
    moved.add(table.id)
  }
  const prices: ReadingPriceRow[] = plan?.prices
    ? plan.prices.flatMap(({ id, notes }) => {
        const block = byId.get(id)
        return block ? [{ block, notes: pick(byId, notes) }] : []
      })
    : localPrices(blocks, open)
  prices.forEach((price) => keep([price.block, ...price.notes]))
  const glance = pick(byId, plan?.glance)
  keep(glance)
  const pros = plan?.pros ? pick(byId, plan.pros) : localPros(blocks, open)
  keep(pros)
  // Other tables of specs or options fold under their caption.
  const folds = new Map<string, ReadingLocalFold>()
  for (const block of blocks) {
    if (block.kind === 'table' && open(block)) {
      folds.set(block.id, { key: `specs-${block.id}`, label: block.text, hint: 'specs' })
    }
  }
  const empty = !table && prices.length === 0 && glance.length === 0 && pros.length === 0
  const top: ReadingProductTop | null = empty
    ? null
    : { kind: 'product', glance, prices, pros, table }
  return { top, moved, folds, pull: new Set<string>() }
}

function paperLayout(article: ReadingArticle, plan: ReadingPlan | null, free: Free) {
  const { blocks } = article
  const byId = new Map(blocks.map((block) => [block.id, block]))
  const abstract = plan?.abstract ? pick(byId, plan.abstract) : localAbstract(blocks, free)
  // The page's "Abstract" heading goes with the plan's abstract, so it is not left behind.
  const label = blocks[blocks.findIndex((block) => block.id === abstract[0]?.id) - 1]
  if (label && isAbstractLabel(label) && free(label)) {
    abstract.unshift(label)
  }
  const moved = new Set(abstract.map((block) => block.id))
  const open: Free = (block) => free(block) && !moved.has(block.id)
  const folds = new Map<string, ReadingLocalFold>()
  blocks.forEach((block, index) => {
    if (block.kind !== 'heading' || !open(block) || folds.has(block.id)) {
      return
    }
    const hint = REFERENCES.test(block.text)
      ? 'references'
      : APPENDIX.test(block.text)
        ? 'appendix'
        : null
    if (hint) {
      for (const inner of section(blocks, index).filter(open)) {
        folds.set(inner.id, { key: `${hint}-${block.id}`, label: block.text, hint })
      }
    }
  })
  const figures = plan?.figures
    ? pick(byId, plan.figures)
    : blocks.filter((block) => block.kind === 'figure' && open(block) && !folds.has(block.id))
  const top: ReadingPaperTop = {
    kind: 'paper',
    abstract,
    keyResult: pick(byId, plan?.keyResult).filter((block) => !moved.has(block.id)),
    figures: plan?.figures || figures.length >= 2 ? figures : [],
    glossary: plan?.glossary ?? []
  }
  const empty =
    abstract.length + top.keyResult.length + top.figures.length + top.glossary.length === 0
  return { top: empty ? null : top, moved, folds, pull: new Set<string>() }
}

function newsLayout(article: ReadingArticle, plan: ReadingPlan | null, free: Free) {
  const { blocks } = article
  const byId = new Map(blocks.map((block) => [block.id, block]))
  const pull = plan?.pullQuotes
    ? plan.pullQuotes
    : blocks
        .filter(
          (block) => block.kind === 'quote' && free(block) && block.text.length <= PULL_MAX_CHARS
        )
        .slice(0, MAX_PULL)
        .map((block) => block.id)
  const timeline = timelineEntries(plan, byId)
  const facts = plan?.facts ?? []
  const top: ReadingNewsTop | null =
    facts.length + timeline.length === 0 ? null : { kind: 'news', facts, timeline }
  return { top, moved: new Set<string>(), folds: new Map(), pull: new Set(pull) }
}

function timelineEntries(
  plan: ReadingPlan | null,
  byId: ReadonlyMap<string, ReadingBlock>
): ReadingTimelineEntry[] {
  return (plan?.timeline ?? []).map((item) => ({
    ...item,
    source: (byId.get(item.from)?.text ?? '').replace(/\s+/g, ' ').slice(0, 160)
  }))
}

/** A wiki article's parts come only from the plan; the article text stays as it is. */
function wikiLayout(article: ReadingArticle, plan: ReadingPlan | null): ReadingShapeLayout {
  const byId = new Map(article.blocks.map((block) => [block.id, block]))
  const questions = plan?.questions ?? []
  const timeline = timelineEntries(plan, byId)
  const top: ReadingWikiShapeTop | null =
    questions.length + timeline.length === 0 ? null : { kind: 'wiki', questions, timeline }
  return { top, moved: new Set(), folds: new Map(), pull: new Set() }
}

/**
 * The parts of the product, paper, news and wiki shapes. `taken` holds the blocks the plan already
 * placed (lifted, folded or hidden); local rules leave them alone. Other shapes get nothing here.
 */
export function layoutShape(
  article: ReadingArticle,
  plan: ReadingPlan | null,
  shape: ReadingShape,
  taken: ReadonlySet<string>
): ReadingShapeLayout {
  const free: Free = (block) => !taken.has(block.id)
  if (shape === 'product') {
    return productLayout(article, plan, free)
  }
  if (shape === 'paper') {
    return paperLayout(article, plan, free)
  }
  if (shape === 'news') {
    return newsLayout(article, plan, free)
  }
  if (shape === 'wiki') {
    return wikiLayout(article, plan)
  }
  return EMPTY
}
