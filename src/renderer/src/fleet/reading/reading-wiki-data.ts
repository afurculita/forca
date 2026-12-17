// Forca fork: a wiki page's extra parts for the reading view (fleet/plans/wikipedia.md, step 1), and
// how its links read: an article link (it gets a peek), a footnote mark, or a "citation needed" tag.
// The page is not trusted: every field is checked here.
import { isRecord, line, lines, str, webLink } from './reading-sanitize'
import { toPlace, type WikiPlace } from './reading-wiki-map'

export type ReadingWikiRow = { kind: 'row' | 'head'; label: string; value: string }

export type ReadingWikiFacts = {
  image: string
  caption: string
  /** The image file's own width when the page gave it (0 when not). */
  imageWidth?: number
  /** The picture's own page, like ".../wiki/File:Ada.jpg" (author and license). */
  imageLink?: string
  rows: ReadingWikiRow[]
}

/** A footnote: its text, and the cited page's address with its archive copy, when it links them. */
export type WikiNote = { text: string; urls: string[] }

/** The article in another language: its code ("fr"), own name ("Français") and address. */
export type WikiLang = { code: string; name: string; url: string; label: string }

export type ReadingWiki = {
  /** The wiki's name, like "Wikipedia". */
  site: string
  title: string
  /** The one-line description under the title, like "British mathematician (1912–1954)". */
  description: string
  /** "For other uses, see …" lines. */
  hatnotes: string[]
  /** The infobox, or null when the page has none. */
  facts: ReadingWikiFacts | null
  /** Footnotes by the mark's label: "3" for "[3]". */
  notes: Map<string, WikiNote>
  /** The Simple English version of the article, when the page links one. */
  simpleUrl: string
  /** The article in other languages, in the page's order. */
  langs: WikiLang[]
  /** Where the article's place is, for the map beside the cover; null when it is not a place. */
  place: WikiPlace | null
}

const MAX_LANGS = 400

function toLangs(raw: unknown): WikiLang[] {
  const langs: WikiLang[] = []
  const seen = new Set<string>()
  for (const entry of Array.isArray(raw) ? raw.slice(0, MAX_LANGS) : []) {
    if (!Array.isArray(entry)) {
      continue
    }
    const code = line(entry[0], 24).toLowerCase()
    const name = line(entry[1], 80)
    const url = webLink(entry[2])
    if (/^[a-z]{2,3}(?:-[a-z0-9]{1,8})*$/.test(code) && name && url && !seen.has(code)) {
      seen.add(code)
      langs.push({ code, name, url, label: line(entry[3], 200) })
    }
  }
  return langs
}

/**
 * Languages the reader knows first, in their order (from the app's and system's language list),
 * then the rest in the page's order.
 */
export function sortWikiLangs(langs: WikiLang[], preferred: readonly string[]): WikiLang[] {
  const rank = new Map<string, number>()
  preferred.forEach((tag, index) => {
    const primary = tag.toLowerCase().split(/[-_]/)[0] ?? ''
    if (primary && !rank.has(primary)) {
      rank.set(primary, index)
    }
  })
  const rankOf = (lang: WikiLang): number =>
    rank.get(lang.code) ?? rank.get(lang.code.split('-')[0] ?? '') ?? Number.POSITIVE_INFINITY
  return langs
    .map((lang, index) => ({ lang, index }))
    .sort((a, b) => rankOf(a.lang) - rankOf(b.lang) || a.index - b.index)
    .map((entry) => entry.lang)
}

const MAX_ROWS = 40
const MAX_NOTES = 400

function toRow(raw: unknown): ReadingWikiRow | null {
  if (!isRecord(raw)) {
    return null
  }
  const label = line(raw.label, 80)
  if (raw.kind === 'head') {
    return label ? { kind: 'head', label, value: '' } : null
  }
  const value = line(raw.value, 300)
  return label && value ? { kind: 'row', label, value } : null
}

function toFacts(raw: unknown): ReadingWikiFacts | null {
  if (!isRecord(raw)) {
    return null
  }
  const rows = Array.isArray(raw.rows)
    ? raw.rows
        .slice(0, MAX_ROWS)
        .map(toRow)
        .filter((row) => row !== null)
    : []
  // A trailing group head with no rows under it says nothing.
  while (rows.at(-1)?.kind === 'head') {
    rows.pop()
  }
  const image = webLink(raw.image) ?? ''
  if (rows.length === 0 && !image) {
    return null
  }
  const width = typeof raw.imageWidth === 'number' ? Math.round(raw.imageWidth) : 0
  const imageWidth = width > 0 && width <= 50_000 ? width : 0
  const imageLink = image ? (webLink(raw.imageLink) ?? '') : ''
  return {
    image,
    caption: line(raw.caption, 240),
    ...(imageWidth ? { imageWidth } : {}),
    ...(imageLink ? { imageLink } : {}),
    rows
  }
}

/** The wiki extras the page sent back, or undefined when the page is not a wiki page. */
export function toWikiInfo(raw: unknown): ReadingWiki | undefined {
  if (!isRecord(raw)) {
    return undefined
  }
  const notes = new Map<string, WikiNote>()
  if (Array.isArray(raw.notes)) {
    for (const pair of raw.notes.slice(0, MAX_NOTES)) {
      if (Array.isArray(pair)) {
        const label = line(pair[0], 24)
        const text = str(pair[1], 700).trim()
        if (label && text && !notes.has(label)) {
          const urls = pair
            .slice(2, 4)
            .map((url) => webLink(url))
            .filter((url): url is string => url !== null)
          notes.set(label, { text, urls })
        }
      }
    }
  }
  return {
    site: line(raw.site, 80),
    title: line(raw.title),
    description: line(raw.description, 240),
    hatnotes: lines(raw.hatnotes, 4),
    facts: toFacts(raw.facts),
    notes,
    simpleUrl: webLink(raw.simpleUrl) ?? '',
    langs: toLangs(raw.langs),
    place: toPlace(raw.place)
  }
}

/** Wiki namespaces that are not articles: their links open, but get no peek. */
const NOT_ARTICLES =
  /^(?:.+ talk|talk|user|wikipedia|wp|project|file|image|mediawiki|template|help|category|portal|draft|module|special|timedtext|book|media|wiktionary|wikt|w|s|q|commons|meta|mw)$/i

function sameDocument(a: URL, b: URL): boolean {
  return a.origin === b.origin && a.pathname === b.pathname && a.search === b.search
}

/** What a link in a wiki article is, so the view can draw it. */
export type WikiLinkKind =
  | { kind: 'article'; title: string; href: string }
  | { kind: 'note'; label: string }
  | { kind: 'citation-needed' }
  | { kind: 'other' }

export function wikiLinkKind(href: string, text: string, pageUrl: string): WikiLinkKind {
  let url: URL
  let page: URL
  try {
    url = new URL(href)
    page = new URL(pageUrl)
  } catch {
    return { kind: 'other' }
  }
  if (sameDocument(url, page)) {
    if (url.hash === '#forca-citation-needed') {
      return { kind: 'citation-needed' }
    }
    if (url.hash.startsWith('#cite_note')) {
      const label = text.replace(/^\[|\]$/g, '').trim()
      return label ? { kind: 'note', label } : { kind: 'other' }
    }
    return { kind: 'other' }
  }
  if (url.origin !== page.origin || !url.pathname.startsWith('/wiki/') || url.search) {
    return { kind: 'other' }
  }
  let title: string
  try {
    title = decodeURIComponent(url.pathname.slice('/wiki/'.length)).replace(/_/g, ' ').trim()
  } catch {
    return { kind: 'other' }
  }
  const colon = title.indexOf(':')
  if (!title || (colon > 0 && NOT_ARTICLES.test(title.slice(0, colon).trim()))) {
    return { kind: 'other' }
  }
  url.hash = ''
  return { kind: 'article', title, href: url.href }
}
