// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { Readability } from '@mozilla/readability'
import { extractReadingInGuest } from './reading-guest-extract'
import { EXTRACT_SCRIPT, READERABLE_SCRIPT } from './reading-guest-scripts'
import { toReadingArticle } from './reading-article'

const words = (count: number, word: string): string => Array(count).fill(word).join(' ')

const ARTICLE_HTML = `
<header><nav>Home Products Pricing NAVTEXT</nav></header>
<aside class="sidebar ad">Buy now ADTEXT sponsored</aside>
<main><article>
  <h1>The Long Read</h1>
  <p>${words(60, 'Lorem')} <a href="https://example.com/more">more here</a> and <a href="javascript:void(0)">bad</a>.</p>
  <h2>Second part</h2>
  <p>${words(60, 'Ipsum')}</p>
  <ul><li>First item</li><li>Second item</li></ul>
  <pre>const answer = 42</pre>
  <blockquote>${words(30, 'Quoted')}</blockquote>
  <p>${words(60, 'Dolor')}</p>
</article></main>
<footer>Copyright FOOTERTEXT</footer>`

function load(html: string): void {
  document.title = 'The Long Read | Site'
  document.body.innerHTML = html
}

describe('extractReadingInGuest', () => {
  it('turns the article into plain blocks without the page chrome', () => {
    load(ARTICLE_HTML)
    const article = toReadingArticle(extractReadingInGuest(Readability, document, window))
    expect(article).not.toBeNull()
    const kinds = article?.blocks.map((block) => block.kind) ?? []
    expect(kinds).toContain('para')
    expect(kinds).toContain('heading')
    expect(kinds).toContain('list')
    expect(kinds).toContain('code')
    expect(kinds).toContain('quote')
    const text = JSON.stringify(article)
    expect(text).not.toContain('NAVTEXT')
    expect(text).not.toContain('ADTEXT')
    expect(text).not.toContain('FOOTERTEXT')
    expect(text).not.toContain('javascript:')
    const withLink = article?.blocks.find((block) => block.links?.length)
    expect(withLink?.links).toEqual([{ text: 'more here', href: 'https://example.com/more' }])
    expect(article?.blocks.find((block) => block.kind === 'list')?.items).toEqual([
      'First item',
      'Second item'
    ])
  })

  it('leaves the live page untouched', () => {
    load(ARTICLE_HTML)
    const before = document.body.innerHTML
    extractReadingInGuest(Readability, document, window)
    expect(document.body.innerHTML).toBe(before)
  })
})

describe('guest scripts', () => {
  it('run as plain source text in a page', () => {
    load(ARTICLE_HTML)
    // Indirect eval: the scripts run in the page's global scope, as executeJavaScript runs them.
    // oxlint-disable-next-line no-eval -- the guest scripts are source text by design.
    const run = (source: string): unknown => (0, eval)(source)
    expect(typeof run(READERABLE_SCRIPT)).toBe('boolean')
    const article = toReadingArticle(run(EXTRACT_SCRIPT))
    expect(article?.blocks.some((block) => block.text.startsWith('Lorem'))).toBe(true)
    expect('Readability' in window).toBe(false)
  })
})
