// Forca fork: the product, paper and news parts of the reading view's layout plan
// (fleet/plans/reading-mode.md, step 3): their prompt rules and their checks. Each part is kept only
// for its own shape and only when it is not empty. Model text (glossary, facts, timeline) is cut
// short and must link to a block that is shown. Shared code stays ASCII only.
import type {
  ReadingGlossaryItem,
  ReadingPlan,
  ReadingPlanBlockKind,
  ReadingPrice,
  ReadingShape,
  ReadingQuestion,
  ReadingSummaryItem,
  ReadingTimelineItem
} from './reading-plan'

export const SHAPE_LIMITS = {
  prices: 4,
  notes: 4,
  glance: 8,
  pros: 6,
  abstract: 4,
  keyResult: 3,
  figures: 24,
  glossary: 8,
  term: 40,
  definition: 160,
  facts: 4,
  fact: 140,
  timeline: 12,
  date: 24,
  event: 100,
  pullQuotes: 3,
  questions: 5,
  question: 100,
  answer: 220
} as const

/** Extra prompt rules for the three shapes. Only the shape picked uses its fields. */
export const SHAPE_RULES = [
  '',
  'Extra fields, only for these shapes (leave them out for other shapes):',
  '- product: "table": the id of the one table that compares best (specs or options side by side).',
  '  "prices": [{"id": a price block, "notes": [ids of its fine print: shipping, "from", per month, conditions, footnotes]}], at most 4.',
  '  "glance": the blocks with the product name and its key specs, at most 8. "pros": pros and cons lists and their headings.',
  '  hide or fold marketing fluff, repeated badges, "customers also bought", review widgets, cookie and newsletter notes.',
  '- paper: "abstract": the abstract blocks. "keyResult": the 1 to 3 blocks that state the main finding.',
  '  "figures": the figure blocks worth browsing, in page order.',
  '  "glossary": [{"term": a term as the page writes it, "text": a plain definition under 20 words, "from": the block where the term is first used}],',
  '  at most 8, only terms a general reader may not know. fold the references and long appendices, labelled like "References".',
  '  outline: the sections. summary: empty, the abstract says it.',
  '- news: "facts": who, what, when and where, at most 4 bullets under 16 words: [{"text": "...", "from": [ids]}].',
  '  "timeline": only when the story has dated events, in time order, at most 12:',
  '  [{"date": a short date or time label as the page gives it, "text": what happened in under 10 words, "from": the block that tells it}].',
  '  "pullQuotes": blocks that quote a person, at most 3. hide related links, "read more", share prompts, live-blog chrome and ads.',
  '  summary: empty, the facts say it.'
]

/** Rules for a wiki article, sent only when the page is one (fleet/plans/wikipedia.md, step 2). */
export const WIKI_RULES = [
  '',
  'This page is a wiki article, an encyclopedia entry. For this page use the wiki shape, and:',
  '- summary: the 3 things a reader most needs to know, each under 25 words.',
  '- "questions": the questions a curious reader would ask about this subject, at most 5:',
  '  [{"q": a question under 12 words, "a": the answer as the article gives it, under 35 words, "from": [ids of the blocks that answer it]}].',
  '  Answer only from the blocks; leave a question out when the blocks do not answer it.',
  '- "timeline": only for a person, an event, an organization or a place with a dated history, in time order, at most 12:',
  '  [{"date": a year or date as the article gives it, "text": what happened in under 10 words, "from": the block that tells it}].',
  '- outline: the sections. Do not fold or hide the article text; it is all content.'
]

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A string on one line, cut to `max`; '' for anything else. */
export function line(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

/** Takes ids for one role: known, not used by another role, accepted, at most `max`. */
export type TakeIds = (raw: unknown, max: number, accept?: (id: string) => boolean) => string[]
/** A block's kind; undefined when the caller gave only ids. */
export type KindOf = (id: string) => ReadingPlanBlockKind | undefined

type ShapeRoles = Pick<
  ReadingPlan,
  'table' | 'prices' | 'glance' | 'pros' | 'abstract' | 'keyResult' | 'pullQuotes'
>
type ShapePointers = Pick<ReadingPlan, 'figures' | 'glossary' | 'facts' | 'timeline' | 'questions'>

function set<T extends object, K extends keyof T>(target: T, key: K, value: T[K]): void {
  if (Array.isArray(value) ? value.length > 0 : value !== undefined) {
    target[key] = value
  }
}

/**
 * The blocks the shape moves or restyles. These are roles: a block taken here is not folded or
 * hidden too. Roles that need a kind (a table, a quote) are dropped when the kind is not known.
 */
export function takeShapeRoles(
  value: Record<string, unknown>,
  shape: ReadingShape,
  take: TakeIds,
  kindOf: KindOf
): ShapeRoles {
  const roles: ShapeRoles = {}
  const notComment = (id: string): boolean => kindOf(id) !== 'comment'
  if (shape === 'product') {
    const [table] = take(typeof value.table === 'string' ? [value.table] : [], 1, (id) => {
      return kindOf(id) === 'table'
    })
    set(roles, 'table', table)
    const prices: ReadingPrice[] = []
    for (const item of Array.isArray(value.prices) ? value.prices : []) {
      if (!isRecord(item) || prices.length >= SHAPE_LIMITS.prices) {
        continue
      }
      const [id] = take(typeof item.id === 'string' ? [item.id] : [], 1, notComment)
      if (id) {
        prices.push({ id, notes: take(item.notes, SHAPE_LIMITS.notes, notComment) })
      }
    }
    set(roles, 'prices', prices)
    set(roles, 'glance', take(value.glance, SHAPE_LIMITS.glance, notComment))
    set(roles, 'pros', take(value.pros, SHAPE_LIMITS.pros, notComment))
  } else if (shape === 'paper') {
    set(roles, 'abstract', take(value.abstract, SHAPE_LIMITS.abstract, notComment))
    set(roles, 'keyResult', take(value.keyResult, SHAPE_LIMITS.keyResult, notComment))
  } else if (shape === 'news') {
    const quote = (id: string): boolean => kindOf(id) === 'quote' || kindOf(id) === 'para'
    set(roles, 'pullQuotes', take(value.pullQuotes, SHAPE_LIMITS.pullQuotes, quote))
  }
  return roles
}

/** The first shown id in a `from` that may be one id or a list of them. */
function oneFrom(raw: unknown, shown: (id: unknown) => id is string): string | undefined {
  return (Array.isArray(raw) ? raw : [raw]).find(shown)
}

/**
 * The parts that point at blocks without moving them: the figure strip and the model's own text.
 * Every item must link to a shown block; one that cannot is dropped.
 */
export function shapePointers(
  value: Record<string, unknown>,
  shape: ReadingShape,
  shown: (id: unknown) => id is string,
  kindOf: KindOf,
  byPage: (ids: readonly string[]) => string[]
): ShapePointers {
  const parts: ShapePointers = {}
  if (shape === 'paper') {
    const figures = Array.isArray(value.figures)
      ? [...new Set(value.figures.filter(shown))].filter((id) => kindOf(id) === 'figure')
      : []
    set(parts, 'figures', byPage(figures).slice(0, SHAPE_LIMITS.figures))
    const glossary: ReadingGlossaryItem[] = []
    const terms = new Set<string>()
    for (const item of Array.isArray(value.glossary) ? value.glossary : []) {
      if (!isRecord(item) || glossary.length >= SHAPE_LIMITS.glossary) {
        continue
      }
      const term = line(item.term, SHAPE_LIMITS.term)
      const text = line(item.text, SHAPE_LIMITS.definition)
      const from = oneFrom(item.from, shown)
      if (term && text && from && !terms.has(term.toLowerCase())) {
        terms.add(term.toLowerCase())
        glossary.push({ term, text, from })
      }
    }
    // Terms in the order a reader meets them.
    const order = byPage(glossary.map((item) => item.from))
    glossary.sort((a, b) => order.indexOf(a.from) - order.indexOf(b.from))
    set(parts, 'glossary', glossary)
  } else if (shape === 'news') {
    const facts: ReadingSummaryItem[] = []
    for (const item of Array.isArray(value.facts) ? value.facts : []) {
      if (!isRecord(item) || facts.length >= SHAPE_LIMITS.facts) {
        continue
      }
      const text = line(item.text, SHAPE_LIMITS.fact)
      const from = Array.isArray(item.from) ? [...new Set(item.from.filter(shown))] : []
      if (text && from.length > 0) {
        facts.push({ text, from: byPage(from) })
      }
    }
    set(parts, 'facts', facts)
    set(parts, 'timeline', takeTimeline(value.timeline, shown))
  } else if (shape === 'wiki') {
    const questions: ReadingQuestion[] = []
    const asked = new Set<string>()
    for (const item of Array.isArray(value.questions) ? value.questions : []) {
      if (!isRecord(item) || questions.length >= SHAPE_LIMITS.questions) {
        continue
      }
      const q = line(item.q, SHAPE_LIMITS.question)
      const a = line(item.a, SHAPE_LIMITS.answer)
      const from = Array.isArray(item.from) ? [...new Set(item.from.filter(shown))] : []
      if (q && a && from.length > 0 && !asked.has(q.toLowerCase())) {
        asked.add(q.toLowerCase())
        questions.push({ q, a, from: byPage(from) })
      }
    }
    set(parts, 'questions', questions)
    set(parts, 'timeline', takeTimeline(value.timeline, shown))
  }
  return parts
}

/** Dated events, each linked to a shown block; the model's order is time order. */
function takeTimeline(raw: unknown, shown: (id: unknown) => id is string): ReadingTimelineItem[] {
  const timeline: ReadingTimelineItem[] = []
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!isRecord(item) || timeline.length >= SHAPE_LIMITS.timeline) {
      continue
    }
    const date = line(item.date, SHAPE_LIMITS.date)
    const text = line(item.text, SHAPE_LIMITS.event)
    const from = oneFrom(item.from, shown)
    if (date && from) {
      // Page order may differ from time order (a story often starts at the end).
      timeline.push(text ? { date, text, from } : { date, from })
    }
  }
  return timeline
}
