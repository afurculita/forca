// Forca fork: checks the agent's layout plan (fleet/plans/reading-mode.md, steps 2 and 3). The reply
// is not trusted: unknown ids are dropped, text is cut short, and a reply that is not a plan gives
// null.
import {
  READING_SHAPES,
  type ReadingFold,
  type ReadingOutlineItem,
  type ReadingPlan,
  type ReadingPlanBlockKind,
  type ReadingShape,
  type ReadingSummaryItem
} from './reading-plan'
import { isRecord, line, shapePointers, takeShapeRoles } from './reading-plan-shapes'

/** A block the plan may point at: its id, with its kind when the caller knows it. */
export type PlanBlockRef = string | { id: string; kind: ReadingPlanBlockKind }

const MAX_SUMMARY = 3
const MAX_SUMMARY_CHARS = 280
const MAX_OUTLINE = 60
const MAX_LABEL_CHARS = 80
const MAX_LIFT = 12
const MAX_FOLDS = 30
const MAX_IDS = 3000

function toShape(value: unknown): ReadingShape | null {
  return READING_SHAPES.find((shape) => shape === value) ?? null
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

/**
 * The plan from a parsed reply, checked against the page's blocks; null when it is not one. Parts
 * that need a block's kind (the comparison table, figures, pull quotes) are kept only when the
 * blocks come with their kinds.
 */
export function checkReadingPlan(
  value: unknown,
  blocks: readonly PlanBlockRef[],
  /** The shape the page already is (a wiki article), whatever the reply says. */
  force?: ReadingShape
): ReadingPlan | null {
  if (!isRecord(value)) {
    return null
  }
  const shape = force ?? toShape(value.shape)
  if (!shape) {
    return null
  }
  const blockIds = blocks.map((block) => (typeof block === 'string' ? block : block.id))
  const kinds = new Map<string, ReadingPlanBlockKind>()
  for (const block of blocks) {
    if (typeof block !== 'string') {
      kinds.set(block.id, block.kind)
    }
  }
  const kindOf = (id: string): ReadingPlanBlockKind | undefined => kinds.get(id)
  const known = new Set(blockIds)
  const order = new Map(blockIds.map((id, index) => [id, index]))
  const byPage = (ids: readonly string[]): string[] =>
    [...ids].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
  const used = new Set<string>()
  // Each block gets one role: lifted, then moved by its shape, then folded, then hidden. Order is
  // the page's.
  const take = (raw: unknown, max: number, accept?: (id: string) => boolean): string[] => {
    if (!Array.isArray(raw)) {
      return []
    }
    const kept = raw
      .slice(0, MAX_IDS)
      .filter((id): id is string => typeof id === 'string' && known.has(id) && !used.has(id))
      .filter((id) => !accept || accept(id))
      .filter((id, index, list) => list.indexOf(id) === index)
      .slice(0, max)
    kept.forEach((id) => used.add(id))
    return byPage(kept)
  }
  const lift = take(value.lift, MAX_LIFT)
  const roles = takeShapeRoles(value, shape, take, kindOf)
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
  const pointers = shapePointers(value, shape, shown, kindOf, byPage)
  return { shape, summary, outline, lift, fold, hide, checklist, ...roles, ...pointers }
}

/** The plan in the model's raw reply, or null when it gave no usable plan. */
export function parseReadingPlan(
  raw: string,
  blocks: readonly PlanBlockRef[],
  force?: ReadingShape
): ReadingPlan | null {
  return checkReadingPlan(extractPlanJson(raw), blocks, force)
}
