// Forca fork: the wiki part of reading mode that runs inside the web page (fleet/plans/wikipedia.md,
// step 1). Like reading-guest-extract.ts it goes to the page as source text with
// Function.prototype.toString, so it must stay self-contained: no imports, no classes, no named
// inner functions. It reads MediaWiki pages (Wikipedia, Wiktionary, Fandom, company wikis) by their
// markup, not by host. It returns plain data only; page HTML never leaves the page.
import type { ReadingKit } from './reading-guest-kit'

/**
 * Reads the wiki parts Readability would lose (short description, hatnotes, the infobox, footnote
 * texts) from the live page, and takes page clutter out of Readability's copy so the article is
 * only the article. Returns null, and leaves the copy alone, when the page is not a MediaWiki page.
 */
export function readWikiExtras(live: Document, copy: Document, kit: ReadingKit): unknown {
  const content = live.querySelector('#mw-content-text .mw-parser-output')
  if (!content) {
    return null
  }
  const clip = (text: string, max: number): string =>
    text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
  // Footnote and citation marks read as noise inside short values.
  const plain = (node: Element, max: number): string =>
    clip(
      kit
        .line(node)
        .replace(
          /\[(?:\d{1,4}|[a-z]{1,2}|[a-z]+ \d{1,4}|citation needed|[^\]]{0,24}needed)\]/gi,
          ''
        )
        .replace(/\s+/g, ' ')
        .trim(),
      max
    )
  // MediaWiki's page config (mw.config), when the page has it.
  const setting = (key: string): unknown => {
    try {
      const mw: unknown = live.defaultView ? Reflect.get(live.defaultView, 'mw') : undefined
      const config: unknown = mw && typeof mw === 'object' ? Reflect.get(mw, 'config') : undefined
      const get: unknown =
        config && typeof config === 'object' ? Reflect.get(config, 'get') : undefined
      return typeof get === 'function' ? get.call(config, key) : undefined
    } catch {
      return undefined
    }
  }
  // The wiki's own name ("Wikipedia").
  const siteName = setting('wgSiteName')
  const site = typeof siteName === 'string' ? siteName : ''

  // Where the article's place is, for the map beside the cover: the coordinates by the title, then
  // the page config's, then the infobox's. The coordinates link's "params" say what kind of place
  // it is ("type:city"), which sets the map's zoom.
  let place: Record<string, unknown> | null = null
  const geo = live.querySelector('#coordinates .geo') ?? content.querySelector('.infobox .geo')
  const pair = /^\s*(-?\d+(?:\.\d+)?)\s*[;,]\s*(-?\d+(?:\.\d+)?)\s*$/.exec(geo?.textContent ?? '')
  const known = setting('wgCoordinates')
  let lat = pair ? Number(pair[1]) : Number.NaN
  let lon = pair ? Number(pair[2]) : Number.NaN
  if (!pair && known && typeof known === 'object') {
    lat = Number(Reflect.get(known, 'lat'))
    lon = Number(Reflect.get(known, 'lon'))
  }
  if (Number.isFinite(lat) && Number.isFinite(lon)) {
    let params = ''
    try {
      const hack = geo?.closest('a[href*="params="]')
      params = hack
        ? (new URL(hack.getAttribute('href') ?? '', live.baseURI).searchParams.get('params') ?? '')
        : ''
    } catch {
      params = ''
    }
    // Wikimedia's map server only draws maps for Wikimedia sites; another wiki names its own.
    const host = live.defaultView?.location.hostname ?? ''
    const wikimedia =
      /(^|\.)(wikipedia|wikivoyage|wikimedia|wiktionary|wikinews|wikiquote|wikisource|wikiversity|wikibooks|wikidata|mediawiki)\.org$/i.test(
        host
      )
    const named = setting('wgKartographerMapServer')
    let mapServer = wikimedia ? 'https://maps.wikimedia.org' : ''
    try {
      mapServer = typeof named === 'string' && named ? new URL(named, live.baseURI).href : mapServer
    } catch {
      // A bad address keeps the default.
    }
    place = { lat, lon, params, mapServer }
  }
  const heading = live.querySelector('#firstHeading')
  const title = heading ? kit.line(heading) : ''
  const short = content.querySelector('.shortdescription')
  const description = short ? plain(short, 200) : ''
  const hatnotes = Array.from(content.querySelectorAll('.hatnote'))
    .filter((node) => !node.closest('.infobox, .navbox, .sidebar'))
    .slice(0, 4)
    .map((node) => plain(node, 300))
    .filter(Boolean)

  // The infobox: its image, caption and rows. A row with only a header starts a group.
  let facts: Record<string, unknown> | null = null
  const box = content.querySelector('table.infobox')
  if (box) {
    const rows: Record<string, string>[] = []
    const img = box.querySelector('.infobox-image img, td img')
    const caption = box.querySelector('.infobox-caption')
    for (const row of Array.from(box.querySelectorAll('tr'))) {
      if (row.closest('table') !== box || rows.length >= 40) {
        continue
      }
      const label = row.querySelector(':scope > th.infobox-label, :scope > th[scope="row"]')
      const data = row.querySelector(':scope > td.infobox-data, :scope > td')
      const head = row.querySelector(':scope > th.infobox-header, :scope > th[colspan]')
      if (label && data) {
        const value = plain(data, 240)
        if (value) {
          rows.push({ kind: 'row', label: plain(label, 60), value })
        }
      } else if (head && !data) {
        const text = plain(head, 80)
        if (text) {
          rows.push({ kind: 'head', label: text, value: '' })
        }
      }
    }
    const loaded =
      img && 'currentSrc' in img && typeof img.currentSrc === 'string' ? img.currentSrc : ''
    const src = img ? loaded || img.getAttribute('src') || '' : ''
    let image = ''
    try {
      image = src ? new URL(src, live.baseURI).href : ''
    } catch {
      image = ''
    }
    // The picture's own page (author and license), for the viewer's "Image page" button.
    let imageLink = ''
    try {
      const anchor = img?.closest('a[href]')
      imageLink = anchor ? new URL(anchor.getAttribute('href') ?? '', live.baseURI).href : ''
    } catch {
      imageLink = ''
    }
    if (rows.length > 0 || image) {
      facts = {
        image: /^https?:/i.test(image) ? image : '',
        caption: caption ? plain(caption, 200) : '',
        imageWidth: Number(img?.getAttribute('data-file-width')) || 0,
        imageLink,
        rows
      }
    }
  }

  // Footnote texts by their marker's label: "[3]" is note "3", "[a]" is note "a".
  const notes: string[][] = []
  const seen = new Set<string>()
  for (const mark of Array.from(content.querySelectorAll('sup.reference a[href^="#"]'))) {
    if (notes.length >= 400) {
      break
    }
    const label = kit
      .line(mark)
      .replace(/^\[|\]$/g, '')
      .trim()
    const target = decodeURIComponent((mark.getAttribute('href') ?? '').slice(1))
    if (!label || seen.has(label) || !target) {
      continue
    }
    const item = live.getElementById(target)
    const text = item ? (item.querySelector('.reference-text') ?? item) : null
    if (text) {
      seen.add(label)
      // The cited page's links, for "Does the source say this?": the page, then an archive copy.
      const hrefs = Array.from(text.querySelectorAll('a.external[href]'))
        .map((link) => {
          try {
            return new URL(link.getAttribute('href') ?? '', live.baseURI).href
          } catch {
            return ''
          }
        })
        .filter((href) => /^https?:/.test(href))
      const archive = hrefs.find((href) => /\/\/(web\.)?archive\.(org|today|ph|is)\//.test(href))
      const page = hrefs.find((href) => href !== archive)
      const urls = [page, archive].filter((href): href is string => Boolean(href))
      notes.push([label, clip(kit.line(text).replace(/^\^\s*(?:[a-z]\s)*/i, ''), 600), ...urls])
    }
  }

  // Readability's copy: take out what is not the article, keep footnote marks as plain links.
  const body = copy.querySelector('#mw-content-text .mw-parser-output')
  if (body) {
    for (const node of Array.from(
      body.querySelectorAll(
        '.mw-editsection, .navbox, .navbox-styles, .vertical-navbox, .sidebar, .hatnote, ' +
          '.ambox, .ombox, .tmbox, .metadata, .infobox, #toc, .toc, .shortdescription, ' +
          '.reflist, .references, .mw-references-wrap, .portalbox, .sistersitebox, ' +
          '.side-box, .mw-empty-elt, style, link'
      )
    )) {
      node.remove()
    }
    // "[citation needed]" becomes one link the view draws as a quiet tag.
    for (const tag of Array.from(body.querySelectorAll('sup.Template-Fact'))) {
      const link = copy.createElement('a')
      link.setAttribute('href', '#forca-citation-needed')
      link.textContent = 'citation needed'
      tag.replaceChildren(link)
    }
    // End matter: the reference and link sections, from their heading to the next one.
    const END =
      /^(references|notes|citations|sources|footnotes|bibliography|works cited|further reading|external links|notes and references|references and notes)$/i
    for (const h2 of Array.from(body.querySelectorAll('h2'))) {
      const name = (h2.querySelector('.mw-headline')?.textContent ?? h2.textContent ?? '').trim()
      if (!END.test(name)) {
        continue
      }
      const start = h2.closest('.mw-heading') ?? h2
      let next = start.nextElementSibling
      while (
        next &&
        next.tagName !== 'H2' &&
        !next.classList.contains('mw-heading2') &&
        !(next.classList.contains('mw-heading') && next.querySelector('h2'))
      ) {
        const after = next.nextElementSibling
        next.remove()
        next = after
      }
      start.remove()
    }
  }

  const simpleLink = live.querySelector(
    'a.interlanguage-link-target[hreflang="en-simple"], a.interlanguage-link-target[hreflang="simple"], a[lang="en-simple"]'
  )
  let simpleUrl = ''
  try {
    const href = simpleLink?.getAttribute('href')
    simpleUrl = href ? new URL(href, live.baseURI).href : ''
  } catch {
    simpleUrl = ''
  }
  // The article in other languages, for "Other languages" (step 5). Simple English has its own link.
  const langs: string[][] = []
  for (const link of Array.from(live.querySelectorAll('a.interlanguage-link-target[hreflang]'))) {
    const code = link.getAttribute('hreflang') ?? ''
    if (langs.length >= 400 || !code || code === 'simple' || code === 'en-simple') {
      continue
    }
    try {
      const href = new URL(link.getAttribute('href') ?? '', live.baseURI).href
      langs.push([code, kit.line(link), href, link.getAttribute('title') ?? ''])
    } catch {
      // A link that is not an address is left out.
    }
  }
  return {
    site,
    title,
    description,
    hatnotes,
    facts,
    notes,
    simpleUrl,
    langs,
    place
  }
}
