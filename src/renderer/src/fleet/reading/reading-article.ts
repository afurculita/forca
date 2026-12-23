// Forca fork: the reading view's article, built from what the page sent back (fleet/plans/reading-mode.md,
// step 1 and "Threads built"). The page is not trusted: every field is checked, and only http/https
// links are kept.

import {
  READING_PLAN_BLOCK_KINDS,
  type ReadingPlanBlockKind
} from '../../../../shared/fleet/reading/reading-plan'
import {
  MAX_TEXT,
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
import {
  evenDepths,
  partsText,
  toComment,
  toThreadInfo,
  type ReadingComment,
  type ReadingThreadInfo
} from './reading-thread-data'
import { toWikiInfo, type ReadingWiki } from './reading-wiki-data'

export { webLink, type ReadingLink }

// One list of kinds for the view and the agent's plan (step 2).
export const READING_BLOCK_KINDS = READING_PLAN_BLOCK_KINDS
export type ReadingBlockKind = ReadingPlanBlockKind

export type ReadingBlock = {
  id: string
  kind: ReadingBlockKind
  text: string
  /** Heading level, 1 to 6. */
  level?: number
  /** List items. */
  items?: string[]
  /** A numbered list. */
  ordered?: boolean
  /** Table cells, row by row. */
  rows?: string[][]
  /** A table whose first row is data, not column names. A table's `text` is its caption. */
  header?: false
  /** A figure's image, as the page shows it. */
  src?: string
  /** A figure's full size in px (the file's own size when the page says it), for its shape. */
  width?: number
  height?: number
  /** A sharper copy of the image from the page's srcset, when it has one. */
  big?: string
  /** A picture of a wiki gallery: drawn as a tile beside the others. */
  gallery?: boolean
  /** Where the image links: its file page on a wiki, or the full image. */
  link?: string
  links?: ReadingLink[]
  /** A comment on a discussion page; its text is its parts, paragraphs apart. */
  comment?: ReadingComment
  /** Where the block starts in the original page, in px from its top. */
  top: number
}

export type ReadingArticle = {
  url: string
  title: string
  byline: string
  siteName: string
  published: string
  lang: string
  dir: 'ltr' | 'rtl'
  /** The page's scroll top when the view opened. */
  scrollY: number
  words: number
  blocks: ReadingBlock[]
  /** Set for a discussion page read by a site adapter: the post's details. */
  thread?: ReadingThreadInfo
  /** Set for a MediaWiki page (fleet/plans/wikipedia.md): its infobox, notes and description. */
  wiki?: ReadingWiki
  /** Set when this is a kept copy shown offline (essential-sites.md step 8): when it was kept. */
  savedAt?: number
}

const MAX_BLOCKS = 3000
const MAX_ITEMS = 500
const MAX_ROWS = 300
const MAX_CELLS = 30

function isKind(value: unknown): value is ReadingBlockKind {
  return READING_BLOCK_KINDS.some((kind) => kind === value)
}

function toBlock(raw: unknown, id: string, fallbackTop: number): ReadingBlock | null {
  if (!isRecord(raw) || !isKind(raw.kind)) {
    return null
  }
  const kind = raw.kind
  const top = Math.max(0, num(raw.top) ?? fallbackTop)
  const block: ReadingBlock = {
    id,
    kind,
    text:
      kind === 'code'
        ? str(raw.text).replace(/\s+$/, '')
        : kind === 'para' || kind === 'quote'
          ? prose(raw.text, MAX_TEXT)
          : line(raw.text, MAX_TEXT),
    top
  }
  if (kind === 'comment') {
    const comment = toComment(raw)
    if (!comment) {
      return null
    }
    return { id, kind, text: partsText(comment.parts), comment, top }
  }
  if (kind === 'heading') {
    block.level = Math.min(6, Math.max(1, Math.round(num(raw.level) ?? 2)))
  }
  if (kind === 'list') {
    block.items = lines(raw.items, MAX_ITEMS)
    block.ordered = raw.ordered === true
    if (block.items.length === 0) {
      return null
    }
  }
  if (kind === 'table') {
    block.rows = Array.isArray(raw.rows)
      ? raw.rows
          .slice(0, MAX_ROWS)
          .map((row) =>
            Array.isArray(row) ? row.slice(0, MAX_CELLS).map((cell) => line(cell)) : []
          )
          .filter((row) => row.some(Boolean))
      : []
    if (block.rows.length === 0) {
      return null
    }
    if (raw.header === false) {
      block.header = false
    }
  }
  if (kind === 'figure') {
    const src = webLink(raw.src)
    if (src) {
      block.src = src
      const width = num(raw.width)
      const height = num(raw.height)
      if (width && height && width > 0 && height > 0 && width <= 50_000 && height <= 50_000) {
        block.width = Math.round(width)
        block.height = Math.round(height)
      }
      const big = webLink(raw.big)
      if (big && big !== src) {
        block.big = big
      }
      const link = webLink(raw.link)
      if (link) {
        block.link = link
      }
      if (raw.gallery === true) {
        block.gallery = true
      }
    }
    if (!src && !block.text) {
      return null
    }
  } else if (kind !== 'list' && kind !== 'table' && !block.text) {
    return null
  }
  const kept = links(raw.links)
  if (kept.length > 0) {
    block.links = kept
  }
  return block
}

export function countWords(text: string): number {
  const matches = text.match(/[\p{L}\p{N}][\p{L}\p{N}'\u2019-]*/gu)
  return matches ? matches.length : 0
}

function blockWords(block: ReadingBlock): number {
  if (block.kind === 'figure') {
    return 0
  }
  const parts = [block.text, ...(block.items ?? []), ...(block.rows ?? []).flat()]
  return parts.reduce((sum, part) => sum + countWords(part), 0)
}

/** The article from the page's raw reply, or null when it has nothing to read. */
export function toReadingArticle(raw: unknown): ReadingArticle | null {
  if (!isRecord(raw) || !Array.isArray(raw.blocks)) {
    return null
  }
  const blocks: ReadingBlock[] = []
  let top = 0
  const thread = toThreadInfo(raw.thread)
  for (const item of raw.blocks.slice(0, MAX_BLOCKS)) {
    const block = toBlock(item, `b${blocks.length}`, top)
    // Comments come only with a thread; a stray one elsewhere is dropped.
    if (block && (thread || block.kind !== 'comment')) {
      blocks.push(block)
      top = block.top
    }
  }
  evenDepths(blocks)
  const wiki = toWikiInfo(raw.wiki)
  const title = wiki?.title || line(raw.title)
  // The title is drawn above the body; a first heading that repeats it would show twice.
  const first = blocks[0]
  if (first?.kind === 'heading' && title && first.text.toLowerCase() === title.toLowerCase()) {
    blocks.shift()
  }
  if (!blocks.some((block) => block.kind === 'para' || block.kind === 'comment')) {
    return null
  }
  return {
    url: webLink(raw.url) ?? '',
    title,
    byline: line(raw.byline),
    siteName: wiki?.site || line(raw.siteName),
    published: line(raw.publishedTime, 60),
    lang: line(raw.lang, 20),
    dir: raw.dir === 'rtl' ? 'rtl' : 'ltr',
    scrollY: Math.max(0, num(raw.scrollY) ?? 0),
    words: blocks.reduce((sum, block) => sum + blockWords(block), 0),
    blocks,
    ...(thread ? { thread } : {}),
    ...(wiki ? { wiki } : {})
  }
}

/** The site line: the site's name, or its host without "www.". */
export function siteLabel(article: Pick<ReadingArticle, 'siteName' | 'url'>): string {
  if (article.siteName) {
    return article.siteName
  }
  try {
    return new URL(article.url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

/** The published date as a short local date, or '' when the page gave none we can read. */
export function publishedLabel(published: string, locale?: string): string {
  if (!published) {
    return ''
  }
  const time = Date.parse(published)
  if (Number.isNaN(time)) {
    return ''
  }
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(time))
}

export type LinkedRun = { text: string; href?: string }

/** A block's text cut into plain runs and link runs, finding each link's text in order. */
export function splitLinkedText(
  text: string,
  blockLinks: readonly ReadingLink[] = []
): LinkedRun[] {
  const runs: LinkedRun[] = []
  let cursor = 0
  for (const link of blockLinks) {
    const at = text.indexOf(link.text, cursor)
    if (at === -1) {
      continue
    }
    if (at > cursor) {
      runs.push({ text: text.slice(cursor, at) })
    }
    runs.push({ text: link.text, href: link.href })
    cursor = at + link.text.length
  }
  if (cursor < text.length) {
    runs.push({ text: text.slice(cursor) })
  }
  return runs
}
