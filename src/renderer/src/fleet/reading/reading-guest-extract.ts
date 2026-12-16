// Forca fork: the part of reading mode that runs inside the web page (fleet/plans/reading-mode.md,
// step 1). It is sent to the page as source text with Function.prototype.toString, so it must stay
// self-contained: no imports, no classes, no named inner functions (a bundler could wrap those in
// helpers the page does not have). It returns plain data only; page HTML never leaves the page.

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
  win: Window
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
      return (node.textContent ?? '').replace(/\s+/g, ' ').trim()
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
    links(node: Element): { text: string; href: string }[] {
      const found: { text: string; href: string }[] = []
      for (const anchor of Array.from(node.querySelectorAll('a[href]'))) {
        const href = tool.url(anchor.getAttribute('href'))
        const text = tool.text(anchor)
        if (text && href) {
          found.push({ text, href })
        }
      }
      return found
    },
    image(node: Element): string {
      const img = node.tagName === 'IMG' ? node : node.querySelector('img')
      return img ? tool.url(img.getAttribute('src')) : ''
    },
    push(node: Element, block: Record<string, unknown>): void {
      blocks.push({ ...block, top: tool.top(node) })
    },
    hasBlockChild(node: Element): boolean {
      return Array.from(node.children).some((child) => BLOCK_TAGS.has(child.tagName))
    },
    walk(node: Element): void {
      for (const child of Array.from(node.children)) {
        tool.visit(child)
      }
    },
    visit(node: Element): void {
      const tag = node.tagName
      // Rules, breaks and code that never shows hold nothing to read.
      if (tag === 'HR' || tag === 'BR' || tag === 'SCRIPT' || tag === 'STYLE') {
        return
      }
      if (/^H[1-6]$/.test(tag)) {
        tool.push(node, { kind: 'heading', level: Number(tag[1]), text: tool.text(node) })
      } else if (tag === 'UL' || tag === 'OL') {
        const items = Array.from(node.children)
          .filter((child) => child.tagName === 'LI')
          .map((child) => tool.text(child))
        tool.push(node, { kind: 'list', ordered: tag === 'OL', items, text: '' })
      } else if (tag === 'DL') {
        const items = Array.from(node.children)
          .filter((child) => child.tagName === 'DT' || child.tagName === 'DD')
          .map((child) => tool.text(child))
        tool.push(node, { kind: 'list', ordered: false, items, text: '' })
      } else if (tag === 'PRE') {
        tool.push(node, { kind: 'code', text: node.textContent ?? '' })
      } else if (tag === 'TABLE') {
        const rows = Array.from(node.querySelectorAll('tr')).map((row) =>
          Array.from(row.children).map((cell) => tool.text(cell))
        )
        tool.push(node, { kind: 'table', rows, text: '' })
      } else if (tag === 'BLOCKQUOTE') {
        tool.push(node, { kind: 'quote', text: tool.text(node), links: tool.links(node) })
      } else if (tag === 'FIGURE' || tag === 'IMG' || tag === 'PICTURE') {
        const code = node.querySelector('pre')
        if (code) {
          tool.push(node, { kind: 'code', text: code.textContent ?? '' })
          return
        }
        const caption = node.querySelector('figcaption')
        const img = tag === 'IMG' ? node : node.querySelector('img')
        const text = caption ? tool.text(caption) : (img?.getAttribute('alt') ?? '').trim()
        tool.push(node, { kind: 'figure', src: tool.image(node), text })
      } else if (tool.hasBlockChild(node)) {
        tool.walk(node)
      } else if (tag === 'P' && !tool.text(node) && node.querySelector('img')) {
        tool.push(node, { kind: 'figure', src: tool.image(node), text: '' })
      } else {
        const text = tool.text(node)
        if (text) {
          tool.push(node, { kind: 'para', text, links: tool.links(node) })
        }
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
    blocks
  }
}
