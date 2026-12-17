// Forca fork: the part of reading mode that runs inside the web page (fleet/plans/reading-mode.md,
// step 1). It is sent to the page as source text with Function.prototype.toString, so it must stay
// self-contained: no imports, no classes, no named inner functions (a bundler could wrap those in
// helpers the page does not have). It returns plain data only; page HTML never leaves the page.
import type { ReadingKit } from './reading-guest-kit'

export type GuestReadabilityResult = {
  title?: string | null
  byline?: string | null
  siteName?: string | null
  publishedTime?: string | null
  lang?: string | null
  dir?: string | null
  content?: unknown
}

export type GuestReadability = new (
  doc: Document,
  options: { serializer: (node: Node) => Node }
) => { parse(): GuestReadabilityResult | null }

/**
 * Parses a copy of the page with Readability and turns the article into plain blocks. Each block's
 * `top` is where its element starts in the live page, so scroll positions map both ways.
 */
export function extractReadingInGuest(
  ReadabilityCtor: GuestReadability,
  doc: Document,
  win: Window,
  kit: ReadingKit,
  readWiki?: (live: Document, copy: Document, kit: ReadingKit) => unknown
): unknown {
  // Readability changes the document it reads, so it reads a copy. The copy has the same tree,
  // so the nth element of each list is the same element.
  const copy = doc.implementation.createHTMLDocument(doc.title)
  copy.removeChild(copy.documentElement)
  copy.appendChild(copy.importNode(doc.documentElement, true))
  const originals = new Map<Element, Element>()
  const live = doc.getElementsByTagName('*')
  const copies = copy.getElementsByTagName('*')
  if (live.length === copies.length) {
    for (let index = 0; index < live.length; index++) {
      originals.set(copies[index], live[index])
    }
  }
  // Relative links in the copy resolve against the page's address.
  const base = copy.createElement('base')
  base.setAttribute('href', doc.baseURI)
  copy.head?.prepend(base)
  // A wiki page: its infobox, notes and clutter are read and taken out of the copy first.
  const wiki = readWiki ? readWiki(doc, copy, kit) : null
  const article = new ReadabilityCtor(copy, { serializer: (node) => node }).parse()
  const root = article?.content
  if (!article || !root || !(root instanceof Element)) {
    return null
  }
  const blocks: Record<string, unknown>[] = []
  const BLOCK_TAGS = new Set([
    'ADDRESS',
    'ARTICLE',
    'ASIDE',
    'BLOCKQUOTE',
    'DETAILS',
    'DIV',
    'DL',
    'FIELDSET',
    'FIGURE',
    'FOOTER',
    'FORM',
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
    'HEADER',
    'HR',
    'IMG',
    'LI',
    'MAIN',
    'NAV',
    'OL',
    'P',
    'PICTURE',
    'PRE',
    'SECTION',
    'TABLE',
    'UL'
  ])
  const tool = {
    text(node: Element): string {
      return kit.line(node)
    },
    top(node: Element): number | null {
      let original = originals.get(node)
      if (!original) {
        for (const inner of Array.from(node.querySelectorAll('*'))) {
          original = originals.get(inner)
          if (original) {
            break
          }
        }
      }
      if (!original) {
        return null
      }
      return Math.round(original.getBoundingClientRect().top + win.scrollY)
    },
    url(value: string | null): string {
      try {
        const href = value ? new URL(value, doc.baseURI).href : ''
        return /^https?:/i.test(href) ? href : ''
      } catch {
        return ''
      }
    },
    /** Text with its paragraph and line breaks kept: one block per paragraph, never glued words. */
    paras(at: Element, nodes: Node[]): void {
      for (const part of kit.parts(nodes)) {
        tool.push(at, part.kind === 'list' ? { ...part, text: '' } : part)
      }
    },
    /** The image the page shows: the live one's loaded source, so lazy images work too. */
    image(node: Element): string {
      const img = node.tagName === 'IMG' ? node : node.querySelector('img')
      if (!img) {
        return ''
      }
      const live = originals.get(img)
      const loaded = live instanceof HTMLImageElement ? live.currentSrc : ''
      return tool.url(loaded || img.getAttribute('src') || img.getAttribute('data-src'))
    },
    /**
     * A figure's image with what makes it show well: its full size (a wiki's file size first), the
     * largest copy in its srcset, and where it links (a wiki's file page).
     */
    picture(node: Element): {
      src: string
      width: number
      height: number
      big: string
      link: string
    } {
      const src = tool.image(node)
      const img = node.tagName === 'IMG' ? node : node.querySelector('img')
      if (!img) {
        return { src, width: 0, height: 0, big: '', link: '' }
      }
      const live = originals.get(img)
      const shown = live instanceof HTMLImageElement ? live : null
      const size = (value: string | null): number => {
        const parsed = Number(value)
        return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0
      }
      const fileWidth = size(img.getAttribute('data-file-width'))
      const fileHeight = size(img.getAttribute('data-file-height'))
      const width = fileWidth || shown?.naturalWidth || size(img.getAttribute('width'))
      const height = fileHeight || shown?.naturalHeight || size(img.getAttribute('height'))
      let big = ''
      let best = 0
      for (const entry of (img.getAttribute('srcset') ?? '').split(',')) {
        const [url, descriptor = '1x'] = entry.trim().split(/\s+/)
        const value = Number.parseFloat(descriptor)
        const score = descriptor.endsWith('w') ? value : value * 1000
        if (url && Number.isFinite(score) && score > best) {
          best = score
          big = tool.url(url)
        }
      }
      const anchor = img.closest('a[href]')
      const link = anchor ? tool.url(anchor.getAttribute('href')) : ''
      return { src, width, height, big, link }
    },
    /**
     * A table's own rows (not a nested table's), its caption as its text, and whether its first
     * row names the columns.
     */
    table(node: Element, caption: string): void {
      const own = Array.from(node.querySelectorAll('tr')).filter((row) => {
        return row.closest('table') === node
      })
      const rows = own.map((row) => Array.from(row.children).map((cell) => tool.text(cell)))
      const first = own[0]
      const header =
        first !== undefined &&
        (first.parentElement?.tagName === 'THEAD' ||
          Array.from(first.children).every((cell) => cell.tagName === 'TH'))
      const named = node.querySelector('caption')
      const text = caption || (named && named.closest('table') === node ? tool.text(named) : '')
      tool.push(node, { kind: 'table', rows, text, header })
    },
    push(node: Element, block: Record<string, unknown>): void {
      blocks.push({ ...block, top: tool.top(node) })
    },
    hasBlockChild(node: Element): boolean {
      return Array.from(node.children).some((child) => BLOCK_TAGS.has(child.tagName))
    },
    /** Children in order. Loose text between blocks is kept as its own paragraphs. */
    walk(node: Element): void {
      let loose: Node[] = []
      for (const child of Array.from(node.childNodes)) {
        if (child instanceof Element && BLOCK_TAGS.has(child.tagName)) {
          tool.paras(node, loose)
          loose = []
          tool.visit(child)
        } else {
          loose.push(child)
        }
      }
      tool.paras(node, loose)
    },
    visit(node: Element): void {
      const tag = node.tagName
      // Rules, breaks and code that never shows hold nothing to read.
      if (tag === 'HR' || tag === 'BR' || tag === 'SCRIPT' || tag === 'STYLE') {
        return
      }
      if (/^H[1-6]$/.test(tag)) {
        tool.push(node, { kind: 'heading', level: Number(tag[1]), text: tool.text(node) })
      } else if (tag === 'UL' && (originals.get(node) ?? node).classList.contains('gallery')) {
        // A wiki gallery: each picture is a figure, drawn together as tiles.
        for (const box of Array.from(node.children)) {
          if (box.tagName !== 'LI' || !box.querySelector('img')) {
            continue
          }
          const note = (originals.get(box) ?? box).querySelector('.gallerytext')
          const text = note ? tool.text(note) : ''
          tool.push(box, { kind: 'figure', gallery: true, text, ...tool.picture(box) })
        }
      } else if (tag === 'UL' || tag === 'OL') {
        const items = Array.from(node.children)
          .filter((child) => child.tagName === 'LI')
          .map((child) => tool.text(child))
        tool.push(node, { kind: 'list', ordered: tag === 'OL', items, text: '' })
      } else if (tag === 'DL') {
        const parts = Array.from(node.children).filter(
          (child) => child.tagName === 'DT' || child.tagName === 'DD'
        )
        // Term and value pairs (spec sheets, metadata) read best as a two-column table.
        const pairs =
          parts.length >= 4 &&
          parts.every((child, index) => {
            return child.tagName === (index % 2 === 0 ? 'DT' : 'DD')
          })
        if (pairs) {
          const rows: string[][] = []
          for (let index = 0; index < parts.length; index += 2) {
            rows.push([tool.text(parts[index]), tool.text(parts[index + 1])])
          }
          tool.push(node, { kind: 'table', rows, text: '', header: false })
        } else {
          const items = parts.map((child) => tool.text(child))
          tool.push(node, { kind: 'list', ordered: false, items, text: '' })
        }
      } else if (tag === 'PRE') {
        tool.push(node, { kind: 'code', text: node.textContent ?? '' })
      } else if (tag === 'TABLE') {
        tool.table(node, '')
      } else if (tag === 'BLOCKQUOTE') {
        for (const part of kit.parts(node)) {
          tool.push(node, part.kind === 'para' ? { ...part, kind: 'quote' } : part)
        }
      } else if (tag === 'FIGURE' || tag === 'IMG' || tag === 'PICTURE') {
        const code = node.querySelector('pre')
        if (code) {
          tool.push(node, { kind: 'code', text: code.textContent ?? '' })
          return
        }
        const caption = node.querySelector('figcaption')
        const table = node.querySelector('table')
        // A captioned table ("Table 2: ...") is a table, with the caption as its text.
        if (table && !node.querySelector('img')) {
          tool.table(table, caption ? tool.text(caption) : '')
          return
        }
        const img = tag === 'IMG' ? node : node.querySelector('img')
        const text = caption ? tool.text(caption) : (img?.getAttribute('alt') ?? '').trim()
        tool.push(node, { kind: 'figure', text, ...tool.picture(node) })
      } else if (tool.hasBlockChild(node)) {
        tool.walk(node)
      } else if (tag === 'P' && !tool.text(node) && node.querySelector('img')) {
        tool.push(node, { kind: 'figure', text: '', ...tool.picture(node) })
      } else {
        tool.paras(node, Array.from(node.childNodes))
      }
    }
  }
  tool.walk(root)
  return {
    url: win.location.href,
    title: article.title ?? doc.title,
    byline: article.byline ?? '',
    siteName: article.siteName ?? '',
    publishedTime: article.publishedTime ?? '',
    lang: article.lang ?? '',
    dir: article.dir ?? '',
    scrollY: win.scrollY,
    blocks,
    ...(wiki ? { wiki } : {})
  }
}
