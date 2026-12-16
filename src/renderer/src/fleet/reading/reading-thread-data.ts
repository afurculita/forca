// Forca fork: the thread data of a discussion page (fleet/plans/reading-mode.md, "Threads built"):
// the post's details and each comment, checked like every other value the page sends back.
import {
  isRecord,
  line,
  lines,
  links,
  num,
  prose,
  str,
  webLink,
  type ReadingLink
} from './reading-sanitize'

/** One paragraph, quote, code block or list inside a comment. */
export type ReadingPart = {
  kind: 'para' | 'quote' | 'code' | 'list'
  text: string
  links?: ReadingLink[]
  items?: string[]
  ordered?: boolean
}

export type ReadingComment = {
  author: string
  /** As the site says it, like "3 hours ago". */
  age: string
  /** The exact time, when the site gives one. */
  time: string
  /** 0 for a top-level comment. */
  depth: number
  /** Written by the person who posted the thread. */
  op: boolean
  score: number | null
  /** Stack Overflow's accepted answer. */
  accepted: boolean
  /** Deleted or dead: kept only as the parent of its replies. */
  dead: boolean
  parts: ReadingPart[]
}

/** The post at the top of a thread page. Title and author are the article's title and byline. */
export type ReadingThreadInfo = {
  site: string
  /** The outside article a link post points at; '' for text posts. */
  linkUrl: string
  age: string
  time: string
  score: number | null
  /** Comments read from this page. */
  count: number
  /** The site's next page of comments; '' when this page has them all. */
  moreUrl: string
}

const MAX_PARTS = 200
const MAX_DEPTH = 60
const PART_KINDS = ['para', 'quote', 'code', 'list'] as const

function isPartKind(value: unknown): value is ReadingPart['kind'] {
  return PART_KINDS.some((kind) => kind === value)
}

function score(value: unknown): number | null {
  const found = num(value)
  return found === null ? null : Math.round(found)
}

export function toParts(value: unknown): ReadingPart[] {
  if (!Array.isArray(value)) {
    return []
  }
  const kept: ReadingPart[] = []
  for (const raw of value.slice(0, MAX_PARTS)) {
    if (!isRecord(raw) || !isPartKind(raw.kind)) {
      continue
    }
    if (raw.kind === 'list') {
      const items = lines(raw.items, MAX_PARTS)
      if (items.length > 0) {
        kept.push({ kind: 'list', text: '', items, ordered: raw.ordered === true })
      }
      continue
    }
    const text = raw.kind === 'code' ? str(raw.text).replace(/\s+$/, '') : prose(raw.text)
    if (!text.trim()) {
      continue
    }
    const found = links(raw.links)
    kept.push(found.length > 0 ? { kind: raw.kind, text, links: found } : { kind: raw.kind, text })
  }
  return kept
}

/** All of a comment's text, paragraphs apart; what counts its words and what the agent sees. */
export function partsText(parts: readonly ReadingPart[]): string {
  return parts
    .map((part) => (part.kind === 'list' ? (part.items ?? []).join('\n') : part.text))
    .join('\n\n')
}

export function toComment(raw: Record<string, unknown>): ReadingComment | null {
  const parts = toParts(raw.parts)
  const dead = parts.length === 0
  if (dead && raw.dead !== true) {
    return null
  }
  return {
    author: line(raw.author, 80),
    age: line(raw.age, 60),
    time: line(raw.time, 60),
    depth: Math.min(MAX_DEPTH, Math.max(0, Math.round(num(raw.depth) ?? 0))),
    op: raw.op === true,
    score: score(raw.score),
    accepted: raw.accepted === true,
    dead,
    parts
  }
}

export function toThreadInfo(raw: unknown): ReadingThreadInfo | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  return {
    site: line(raw.site, 80),
    linkUrl: webLink(raw.linkUrl) ?? '',
    age: line(raw.age, 60),
    time: line(raw.time, 60),
    score: score(raw.score),
    count: Math.max(0, Math.round(num(raw.count) ?? 0)),
    moreUrl: webLink(raw.moreUrl) ?? ''
  }
}

/** Keeps a reply under its parent: no comment sits more than one level below the one before. */
export function evenDepths<T extends { comment?: ReadingComment }>(blocks: T[]): T[] {
  let last = -1
  for (const block of blocks) {
    if (block.comment) {
      block.comment.depth = Math.min(block.comment.depth, last + 1)
      last = block.comment.depth
    }
  }
  return blocks
}
