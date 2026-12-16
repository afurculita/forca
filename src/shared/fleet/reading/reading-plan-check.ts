// Forca fork: checks the agent's layout plan (fleet/plans/reading-mode.md, step 2). The reply is not
// trusted: unknown ids are dropped, text is cut short, and a reply that is not a plan gives null.
import {
  READING_SHAPES,
  type ReadingFold,
  type ReadingOutlineItem,
  type ReadingPlan,
  type ReadingShape,
  type ReadingSummaryItem
} from './reading-plan'

const MAX_SUMMARY = 3
const MAX_SUMMARY_CHARS = 280
const MAX_OUTLINE = 60
const MAX_LABEL_CHARS = 80
const MAX_LIFT = 12
const MAX_FOLDS = 30
const MAX_IDS = 3000

/** Shapes a later step draws; until then they read as an article. */
const LATER_SHAPES = new Set(['product', 'paper', 'news'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function line(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

function toShape(value: unknown): ReadingShape | null {
  const known = READING_SHAPES.find((shape) => shape === value)
  if (known) {
    return known
  }
  return typeof value === 'string' && LATER_SHAPES.has(value) ? 'article' : null
}

/** The first JSON object in the reply, past any code fence or words around it. */
export function extractPlanJson(raw: string): unknown {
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

/** The plan from a parsed reply, checked against the page's block ids; null when it is not one. */
export function checkReadingPlan(value: unknown, blockIds: readonly string[]): ReadingPlan | null {
  if (!isRecord(value)) {
    return null
  }
  const shape = toShape(value.shape)
  if (!shape) {
    return null
  }
  const known = new Set(blockIds)
  const order = new Map(blockIds.map((id, index) => [id, index]))
  const byPage = (ids: readonly string[]): string[] =>
    [...ids].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
  const used = new Set<string>()
  // Each block gets one role: lifted, then folded, then hidden. Order is the page's.
  const take = (raw: unknown, max: number): string[] => {
    if (!Array.isArray(raw)) {
      return []
    }
    const kept = raw
      .slice(0, MAX_IDS)
      .filter((id): id is string => typeof id === 'string' && known.has(id) && !used.has(id))
      .filter((id, index, list) => list.indexOf(id) === index)
      .slice(0, max)
    kept.forEach((id) => used.add(id))
    return byPage(kept)
  }
  const lift = take(value.lift, MAX_LIFT)
  const fold: ReadingFold[] = []
  for (const group of Array.isArray(value.fold) ? value.fold.slice(0, MAX_FOLDS) : []) {
    if (!isRecord(group)) {
      continue
    }
    const ids = take(group.ids, MAX_IDS)
    const label = line(group.label, MAX_LABEL_CHARS)
    if (ids.length > 0) {
      fold.push({ ids, label })
    }
  }
  const hide = take(value.hide, MAX_IDS)
  const hidden = new Set(hide)
  const shown = (id: unknown): id is string =>
    typeof id === 'string' && known.has(id) && !hidden.has(id)

  const summary: ReadingSummaryItem[] = []
  for (const item of Array.isArray(value.summary) ? value.summary : []) {
    if (!isRecord(item) || summary.length >= MAX_SUMMARY) {
      continue
    }
    const text = line(item.text, MAX_SUMMARY_CHARS)
    const from = Array.isArray(item.from) ? [...new Set(item.from.filter(shown))] : []
    // A bullet must link to where it came from; one that cannot is not shown.
    if (text && from.length > 0) {
      summary.push({ text, from: byPage(from) })
    }
  }

  const outline: ReadingOutlineItem[] = []
  const inOutline = new Set<string>()
  for (const item of Array.isArray(value.outline) ? value.outline : []) {
    if (!isRecord(item) || outline.length >= MAX_OUTLINE || !shown(item.id)) {
      continue
    }
    const label = line(item.label, MAX_LABEL_CHARS)
    if (label && !inOutline.has(item.id)) {
      inOutline.add(item.id)
      outline.push({ id: item.id, label })
    }
  }
  outline.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))

  const checklist = Array.isArray(value.checklist)
    ? byPage([...new Set(value.checklist.filter(shown))].slice(0, MAX_IDS))
    : []
  return { shape, summary, outline, lift, fold, hide, checklist }
}

/** The plan in the model's raw reply, or null when it gave no usable plan. */
export function parseReadingPlan(raw: string, blockIds: readonly string[]): ReadingPlan | null {
  return checkReadingPlan(extractPlanJson(raw), blockIds)
}
