// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { Readability } from '@mozilla/readability'
import { extractReadingInGuest } from './reading-guest-extract'
import { makeReadingKit } from './reading-guest-kit'
import { EXTRACT_SCRIPT, READERABLE_SCRIPT } from './reading-guest-scripts'
import { readWikiExtras } from './reading-guest-wiki'
import { toReadingArticle } from './reading-article'

const words = (count: number, word: string): string => Array(count).fill(word).join(' ')

// The shape of a Wikipedia article in the 2024 skin: heading wrappers, an infobox, footnotes.
const WIKI_HTML = `
<div id="mw-navigation">Main page Contents Random article NAVTEXT</div>
<div id="p-lang"><ul>
  <li><a class="interlanguage-link-target" hreflang="fr" lang="fr" title="Ada Lovelace – French" href="https://fr.wikipedia.org/wiki/Ada_Lovelace">Français</a></li>
  <li><a class="interlanguage-link-target" hreflang="simple" lang="en-simple" href="https://simple.wikipedia.org/wiki/Ada_Lovelace">Simple English</a></li>
  <li><a class="interlanguage-link-target" hreflang="ro" lang="ro" title="Ada Lovelace – Romanian" href="//ro.wikipedia.org/wiki/Ada_Lovelace">Română</a></li>
</ul></div>
<h1 id="firstHeading">Ada Lovelace</h1>
<div id="mw-content-text"><div class="mw-parser-output">
  <div class="shortdescription nomobile noexcerpt">English mathematician (1815–1852)</div>
  <div role="note" class="hatnote">For the programming language, see Ada (programming language).</div>
  <div class="ambox">This article needs more sources. AMBOXTEXT</div>
  <table class="infobox vcard"><tbody>
    <tr><td colspan="2" class="infobox-image"><img src="https://upload.example.org/ada.jpg" alt="Portrait"><div class="infobox-caption">Portrait, 1840</div></td></tr>
    <tr><th scope="row" class="infobox-label">Born</th><td class="infobox-data">10 December 1815<sup class="reference"><a href="#cite_note-born-1">[1]</a></sup></td></tr>
    <tr><th colspan="2" class="infobox-header">Signature</th></tr>
    <tr><th scope="row" class="infobox-label">Known for</th><td class="infobox-data">Analytical Engine</td></tr>
  </tbody></table>
  <p>Augusta Ada King was an <a href="/wiki/Mathematician">English mathematician</a> and writer.<sup class="reference"><a href="#cite_note-born-1">[1]</a></sup> ${words(50, 'Lorem')}</p>
  <p>She was the first to see that the machine had uses beyond calculation.<sup class="noprint Inline-Template Template-Fact">[<i><a href="/wiki/Wikipedia:Citation_needed">citation needed</a></i>]</sup> ${words(50, 'Ipsum')}</p>
  <div class="mw-heading mw-heading2"><h2 id="Early_life">Early life</h2><span class="mw-editsection">[<a href="/w/index.php?action=edit">edit</a>]</span></div>
  <p>${words(60, 'Dolor')}<sup class="reference"><a href="#cite_note-2">[2]</a></sup></p>
  <div class="mw-heading mw-heading2"><h2 id="References">References</h2></div>
  <div class="reflist"><ol class="references">
    <li id="cite_note-born-1"><span class="mw-cite-backlink">^ <a href="#cite_ref-born_1-0">a</a> <a href="#cite_ref-born_1-1">b</a></span> <span class="reference-text">Toole, Betty. Ada, the Enchantress of Numbers. 1998.</span></li>
    <li id="cite_note-2"><span class="mw-cite-backlink"><a href="#cite_ref-2">^</a></span> <span class="reference-text"><a class="external text" href="https://example.com/genius">Essinger, James. A Female Genius</a>. 2014. <a class="external text" href="https://web.archive.org/web/2020/https://example.com/genius">Archived</a>.</span></li>
  </ol></div>
  <p>REFTAILTEXT stray paragraph under References.</p>
  <div class="mw-heading mw-heading2"><h2 id="External_links">External links</h2></div>
  <ul><li>EXTLINKTEXT official site</li></ul>
  <div class="navbox">Computing pioneers NAVBOXTEXT</div>
</div></div>
<div id="footer">FOOTERTEXT</div>`

function load(html: string, url = 'https://en.wikipedia.org/wiki/Ada_Lovelace'): void {
  // happy-dom's own hook: the page needs a real address for its links to resolve.
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown = happy && typeof happy === 'object' ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL !== 'function') {
    throw new Error('happy-dom has no setURL')
  }
  setURL.call(happy, url)
  document.title = 'Ada Lovelace - Wikipedia'
  document.documentElement.setAttribute('lang', 'en')
  document.body.innerHTML = html
}

function read() {
  return toReadingArticle(
    extractReadingInGuest(
      Readability,
      document,
      window,
      makeReadingKit(document, window),
      readWikiExtras
    )
  )
}

describe('readWikiExtras', () => {
  it('reads the infobox, description, hatnote and notes of a wiki page', () => {
    load(WIKI_HTML)
    const wiki = read()?.wiki
    expect(wiki?.title).toBe('Ada Lovelace')
    expect(wiki?.description).toBe('English mathematician (1815–1852)')
    expect(wiki?.hatnotes).toEqual([
      'For the programming language, see Ada (programming language).'
    ])
    expect(wiki?.facts?.image).toBe('https://upload.example.org/ada.jpg')
    expect(wiki?.facts?.caption).toBe('Portrait, 1840')
    // Footnote marks leave the short values; group heads stay.
    expect(wiki?.facts?.rows).toEqual([
      { kind: 'row', label: 'Born', value: '10 December 1815' },
      { kind: 'head', label: 'Signature', value: '' },
      { kind: 'row', label: 'Known for', value: 'Analytical Engine' }
    ])
    // Other languages, Simple English left out (it has its own link).
    expect(wiki?.langs).toEqual([
      {
        code: 'fr',
        name: 'Français',
        url: 'https://fr.wikipedia.org/wiki/Ada_Lovelace',
        label: 'Ada Lovelace – French'
      },
      {
        code: 'ro',
        name: 'Română',
        url: 'https://ro.wikipedia.org/wiki/Ada_Lovelace',
        label: 'Ada Lovelace – Romanian'
      }
    ])
    expect(wiki?.simpleUrl).toBe('https://simple.wikipedia.org/wiki/Ada_Lovelace')
    expect(wiki?.notes.get('1')).toEqual({
      text: 'Toole, Betty. Ada, the Enchantress of Numbers. 1998.',
      urls: []
    })
    // A note that links its source keeps the page and its archive copy, page first.
    expect(wiki?.notes.get('2')).toEqual({
      text: 'Essinger, James. A Female Genius. 2014. Archived.',
      urls: [
        'https://example.com/genius',
        'https://web.archive.org/web/2020/https://example.com/genius'
      ]
    })
  })

  it('keeps only the article: no clutter, references or external links', () => {
    load(WIKI_HTML)
    const article = read()
    const text = JSON.stringify(article?.blocks)
    for (const clutter of [
      'NAVTEXT',
      'AMBOXTEXT',
      'NAVBOXTEXT',
      'REFTAILTEXT',
      'EXTLINKTEXT',
      'FOOTERTEXT',
      'Toole, Betty',
      'programming language',
      '[edit]'
    ]) {
      expect(text).not.toContain(clutter)
    }
    expect(article?.blocks.some((block) => block.text === 'Early life')).toBe(true)
    expect(article?.blocks.some((block) => block.text === 'References')).toBe(false)
  })

  it('keeps footnote marks and citation tags as links the view can draw', () => {
    load(WIKI_HTML)
    const first = read()?.blocks.find((block) => block.text.startsWith('Augusta'))
    expect(first?.text).toContain('writer.[1]')
    expect(first?.links).toContainEqual({
      text: '[1]',
      href: 'https://en.wikipedia.org/wiki/Ada_Lovelace#cite_note-born-1'
    })
    const second = read()?.blocks.find((block) => block.text.startsWith('She was'))
    expect(second?.links).toContainEqual({
      text: 'citation needed',
      href: 'https://en.wikipedia.org/wiki/Ada_Lovelace#forca-citation-needed'
    })
  })

  it('reads the place by the title and its kind, for the map beside the cover', () => {
    const coordinates =
      '<span id="coordinates"><a href="https://geohack.toolforge.org/geohack.php?pagename=London&amp;params=51_30_26_N_0_7_39_W_region:GB_type:city(9122909)">' +
      '<span class="geo-dec">51.50722°N 0.12750°W</span><span style="display:none"><span class="geo">51.50722; -0.12750</span></span></a></span>'
    load(
      WIKI_HTML.replace('<div id="mw-content-text">', `${coordinates}<div id="mw-content-text">`)
    )
    expect(read()?.wiki?.place).toEqual({
      lat: 51.50722,
      lon: -0.1275,
      zoom: 9,
      mapServer: 'https://maps.wikimedia.org'
    })
    // Another wiki has no map server unless its page config names one.
    load(
      WIKI_HTML.replace('<div id="mw-content-text">', `${coordinates}<div id="mw-content-text">`),
      'https://wiki.example.org/wiki/London'
    )
    expect(read()?.wiki?.place).toBeNull()
    load(WIKI_HTML)
    expect(read()?.wiki?.place).toBeNull()
  })

  it('leaves pages that are not wiki pages alone', () => {
    load(`<article><h1>Plain</h1><p>${words(80, 'Plain')}</p></article>`, 'https://example.com/')
    const article = read()
    expect(article).not.toBeNull()
    expect(article?.wiki).toBeUndefined()
  })

  it('runs as the page script, with the 📖 shown even on a short stub', () => {
    load(WIKI_HTML)
    // Indirect eval: the scripts run in the page's global scope, as executeJavaScript runs them.
    // oxlint-disable-next-line no-eval -- the guest scripts are source text by design.
    const run = (source: string): unknown => (0, eval)(source)
    const article = toReadingArticle(run(EXTRACT_SCRIPT))
    expect(article?.wiki?.facts?.rows.length).toBe(3)
    load(
      `<h1 id="firstHeading">Stub</h1><div id="mw-content-text"><div class="mw-parser-output"><p>Short.</p></div></div>`
    )
    expect(run(READERABLE_SCRIPT)).toBe(true)
  })
})
