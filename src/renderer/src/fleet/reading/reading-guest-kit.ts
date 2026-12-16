// Forca fork: helpers reading mode uses inside the web page (fleet/plans/reading-mode.md). Like
// reading-guest-extract.ts it goes to the page as source text with Function.prototype.toString, so
// it must stay self-contained: no imports, no classes, no named inner functions. It reads text with
// its breaks kept (paragraphs, <br> lines, code, quotes) and turns a thread adapter's find into the
// plain data the reading view checks. Page HTML never leaves the page.

export type GuestLink = { text: string; href: string }

export type GuestPart = {
  kind: 'para' | 'quote' | 'code' | 'list'
  text: string
  links?: GuestLink[]
  items?: string[]
  ordered?: boolean
}

/** One comment as a site adapter finds it; `kit.finish` reads its text. */
export type GuestComment = {
  /** The comment's own row: its top maps scroll positions. */
  row: Element
  body: Element | null
  author: string
  age?: string
  time?: string
  /** Nesting as the site counts it; `finish` makes the lowest 0. */
  depth: number
  score?: number | null
  accepted?: boolean
  dead?: boolean
}

/** A discussion page as a site adapter finds it. */
export type GuestThread = {
  site: string
  title: string
  author: string
  age?: string
  time?: string
  score?: number | null
  /** The outside article a link post points at. */
  linkUrl?: string
  /** The post's own element, for its top. */
  head: Element | null
  body: Element | null
  comments: GuestComment[]
  /** The site's next page of comments. */
  moreUrl?: string
}

type Run = { text: string; links: GuestLink[] }

export function makeReadingKit(doc: Document, win: Window) {
  // Elements that start a new line of text. Table parts too: layout tables glue words otherwise.
  const BREAKS = new Set(
    (
      'ADDRESS ARTICLE ASIDE BLOCKQUOTE CAPTION CENTER DD DETAILS DIV DL DT FIELDSET FIGCAPTION ' +
      'FIGURE FOOTER FORM H1 H2 H3 H4 H5 H6 HEADER HR LI MAIN NAV OL P PRE SECTION SUMMARY TABLE ' +
      'TBODY TD TFOOT TH THEAD TR UL'
    ).split(' ')
  )
  const SKIP = new Set(
    'BUTTON IFRAME IMG INPUT NOSCRIPT OBJECT SCRIPT SELECT STYLE SVG TEMPLATE TEXTAREA VIDEO'.split(
      ' '
    )
  )
  const kit = {
    /** An absolute http or https address, or ''. */
    url(value: string | null | undefined): string {
      try {
        const href = value ? new URL(value, doc.baseURI).href : ''
        return /^https?:/i.test(href) ? href : ''
      } catch {
        return ''
      }
    },
    top(node: Element | null | undefined): number | null {
      return node ? Math.round(node.getBoundingClientRect().top + win.scrollY) : null
    },
    /** The first whole number in a text like "642 points" or "1,204", or null. */
    num(value: string | null | undefined): number | null {
      const match = /-?\d[\d,]*/.exec(value ?? '')
      const parsed = match ? Number(match[0].replace(/,/g, '')) : Number.NaN
      return Number.isFinite(parsed) ? parsed : null
    },
    /** All the text of a node on one line, with a space wherever a line or block broke. */
    line(node: Element | null | undefined): string {
      if (!node) {
        return ''
      }
      return kit
        .parts(node)
        .map((part) => (part.kind === 'list' ? (part.items ?? []).join(' ') : part.text))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
    },
    /** The first element under `node` matching `selector` that belongs to `node`, not to a reply. */
    own(node: Element, selector: string, scope: string): Element | null {
      for (const found of Array.from(node.querySelectorAll(selector))) {
        if (found.closest(scope) === node) {
          return found
        }
      }
      return null
    },
    /** A node's text as paragraphs, quotes, code and lists. `skip` drops matching elements. */
    parts(node: Element | Node[], skip = ''): GuestPart[] {
      const out: GuestPart[] = []
      const run: Run = { text: '', links: [] }
      kit.walk(Array.isArray(node) ? node : Array.from(node.childNodes), out, run, skip)
      kit.flush(out, run)
      return out
    },
    walk(nodes: Node[], out: GuestPart[], run: Run, skip: string): void {
      for (const child of nodes) {
        if (child.nodeType === 3) {
          run.text += (child.nodeValue ?? '').replace(/\s+/g, ' ')
          continue
        }
        if (!(child instanceof Element)) {
          continue
        }
        const tag = child.tagName.toUpperCase()
        if (
          SKIP.has(tag) ||
          child.hasAttribute('hidden') ||
          child.getAttribute('aria-hidden') === 'true' ||
          (skip && child.matches(skip))
        ) {
          continue
        }
        if (tag === 'BR') {
          run.text += '\n'
        } else if (tag === 'PRE') {
          kit.flush(out, run)
          const code = (child.textContent ?? '').replace(/\s+$/, '')
          if (code.trim()) {
            out.push({ kind: 'code', text: code })
          }
        } else if (tag === 'BLOCKQUOTE') {
          kit.flush(out, run)
          for (const part of kit.parts(child, skip)) {
            out.push(part.kind === 'para' ? { ...part, kind: 'quote' } : part)
          }
        } else if (tag === 'UL' || tag === 'OL') {
          kit.flush(out, run)
          const items = Array.from(child.children)
            .filter((item) => item.tagName.toUpperCase() === 'LI')
            .map((item) => kit.line(item))
            .filter(Boolean)
          if (items.length > 0) {
            out.push({ kind: 'list', text: '', items, ordered: tag === 'OL' })
          }
        } else {
          if (tag === 'A') {
            const href = kit.url(child.getAttribute('href'))
            const text = (child.textContent ?? '').replace(/\s+/g, ' ').trim()
            if (href && text) {
              run.links.push({ text, href })
            }
          }
          const breaks = BREAKS.has(tag)
          if (breaks) {
            kit.flush(out, run)
          }
          kit.walk(Array.from(child.childNodes), out, run, skip)
          if (breaks) {
            kit.flush(out, run)
          }
        }
      }
    },
    /** Ends the text gathered so far: a blank line starts a new paragraph, ">" lines are quotes. */
    flush(out: GuestPart[], run: Run): void {
      const links = run.links
      const text = run.text
      run.text = ''
      run.links = []
      for (const chunk of text.split(/ *\n *\n\s*/)) {
        const lines = chunk
          .split('\n')
          .map((value) => value.replace(/ +/g, ' ').trim())
          .filter(Boolean)
        if (lines.length === 0) {
          continue
        }
        const quote = lines[0].startsWith('>')
        const body = (quote ? lines.map((value) => value.replace(/^>+\s?/, '')) : lines).join('\n')
        const mine = links.filter((link) => body.includes(link.text))
        links.splice(0, links.length, ...links.filter((link) => !mine.includes(link)))
        out.push({ kind: quote ? 'quote' : 'para', text: body, links: mine })
      }
    },
    /** The reading view's data for a thread, or null when the adapter found nothing to read. */
    finish(raw: GuestThread | null): unknown {
      if (!raw || !raw.title) {
        return null
      }
      const blocks: Record<string, unknown>[] = []
      const postTop = kit.top(raw.body ?? raw.head)
      for (const part of raw.body ? kit.parts(raw.body) : []) {
        blocks.push({ ...part, top: postTop })
      }
      const found = raw.comments
      const base = found.length > 0 ? Math.min(...found.map((comment) => comment.depth)) : 0
      let last = -1
      let kept = 0
      found.forEach((comment, index) => {
        const next = found[index + 1]
        const replies = next !== undefined && next.depth > comment.depth
        const parts = comment.dead || !comment.body ? [] : kit.parts(comment.body, '.reply')
        // A deleted or empty comment stays only as the parent of its replies.
        if (parts.length === 0 && !replies) {
          return
        }
        const depth = Math.min(Math.max(0, comment.depth - base), last + 1)
        last = depth
        kept++
        blocks.push({
          kind: 'comment',
          text: '',
          author: comment.author,
          age: comment.age ?? '',
          time: comment.time ?? '',
          depth,
          op: comment.author !== '' && comment.author === raw.author,
          score: comment.score ?? null,
          accepted: comment.accepted === true,
          dead: parts.length === 0,
          parts,
          top: kit.top(comment.row)
        })
      })
      if (blocks.length === 0) {
        return null
      }
      return {
        url: win.location.href,
        title: raw.title,
        byline: raw.author,
        siteName: raw.site,
        publishedTime: '',
        lang: doc.documentElement.lang ?? '',
        dir: doc.dir ?? '',
        scrollY: win.scrollY,
        thread: {
          site: raw.site,
          linkUrl: raw.linkUrl ?? '',
          age: raw.age ?? '',
          time: raw.time ?? '',
          score: raw.score ?? null,
          count: kept,
          moreUrl: raw.moreUrl ?? ''
        },
        blocks
      }
    }
  }
  return kit
}

export type ReadingKit = ReturnType<typeof makeReadingKit>
