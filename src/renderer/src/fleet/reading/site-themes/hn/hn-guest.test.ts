// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { HN_TOOL_DEFAULTS, type HnOptions } from './hn-guest-types'
import { hackerNewsScript, readHnMessage } from './hn-script'

// A small page that copies Hacker News's markup (not real content).
const row = (id: number, depth: number, user: string, html: string, extra = ''): string =>
  `<tr class="athing comtr ${extra}" id="${id}"><td><table border="0"><tr>
  <td class="ind" indent="${depth}"><img src="s.gif" height="1" width="${depth * 40}"></td>
  <td valign="top" class="votelinks"><a id="up_${id}" href="vote?id=${id}"><div class="votearrow"></div></a></td>
  <td class="default"><div><span class="comhead">
  <a href="user?id=${user}" class="hnuser">${user}</a>
  <span class="age"><a href="item?id=${id}">1 hour ago</a></span>
  <span class="navs"> | <a href="#1" class="clicky">parent</a> <a class="togg clicky" href="javascript:void(0)">[–]</a></span>
  </span></div><br><div class="comment"><div class="commtext c00">${html}</div>
  <div class="reply"><p><font size="1"><u><a href="reply?id=${id}">reply</a></u></font></p></div></div>
  </td></tr></table></td></tr>`

const page = (rows: string): string => `<table id="hnmain"><tr><td>
<table class="fatitem"><tr class="athing submission" id="100"><td class="title"><span class="titleline">
<a href="https://example.com/why">Why</a></span></td></tr>
<tr><td class="subtext"><span class="subline">by <a href="user?id=poster" class="hnuser">poster</a>
<a href="item?id=100">5&nbsp;comments</a></span></td></tr></table>
<table class="comment-tree"><tbody>${rows}</tbody></table></td></tr></table>`

const THREAD = [
  row(1, 0, 'alice', 'Use `grep -r` first.'),
  row(2, 1, 'poster', 'Thanks.'),
  row(3, 2, 'bob', 'Deeper.'),
  row(4, 3, 'carol', 'Deepest.'),
  row(5, 0, 'dave', 'Second thread.', 'coll'),
  row(6, 1, 'erin', 'Reply to dave.', 'noshow')
]

const words = {
  folded: '{{count}} replies folded',
  foldedSelf: 'folded',
  count: '{{count}} comments',
  countNew: '{{count}} comments · {{fresh}} new'
}
const options = (patch: Partial<HnOptions> = {}): HnOptions => ({
  off: false,
  fold: 0,
  markPoster: true,
  tools: { ...HN_TOOL_DEFAULTS, loadAll: false },
  words,
  ...patch
})

function run(script: string): unknown {
  return new Function(`return ${script}`)()
}

function open(url: string, html: string): void {
  const happy: unknown = Reflect.get(window, 'happyDOM')
  const setURL: unknown =
    typeof happy === 'object' && happy !== null ? Reflect.get(happy, 'setURL') : null
  if (typeof setURL === 'function') {
    setURL.call(happy, url)
  }
  // A new page load: the script's memory of this document goes.
  Reflect.set(window, '__forcaHn', undefined)
  document.body.innerHTML = html
}

const rowOf = (id: number): HTMLElement => {
  const found = document.getElementById(String(id))
  if (!found) {
    throw new Error(`no row ${id}`)
  }
  return found
}
const key = (name: string): void => {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }))
}

beforeEach(() => {
  localStorage.clear()
})

describe('Hacker News page script', () => {
  it('reads the thread, marks top-level threads and the poster, and shows `code`', () => {
    open('https://news.ycombinator.com/item?id=100', page(THREAD.join('')))
    expect(run(hackerNewsScript(options()))).toBe(6)
    expect(rowOf(1).classList.contains('forca-top')).toBe(true)
    expect(rowOf(2).classList.contains('forca-top')).toBe(false)
    expect(rowOf(2).querySelector('a.hnuser')?.classList.contains('forca-poster')).toBe(true)
    expect(rowOf(1).querySelector('[data-forca-code] code')?.textContent).toBe('grep -r')
    expect(document.querySelector('[data-forca-hn-count]')?.textContent).toBe('6 comments')
  })

  it('takes over Hacker News folding: [–] folds the subtree, remembered, and undo puts all back', () => {
    open('https://news.ycombinator.com/item?id=100', page(THREAD.join('')))
    run(hackerNewsScript(options()))
    // The comment Hacker News had collapsed starts folded the Forca way.
    expect(rowOf(5).classList.contains('forca-shut')).toBe(true)
    expect(rowOf(6).classList.contains('forca-hide')).toBe(true)
    rowOf(1).querySelector<HTMLElement>('a.togg')?.click()
    expect(rowOf(1).classList.contains('forca-shut')).toBe(true)
    expect(['2', '3', '4'].every((id) => rowOf(Number(id)).classList.contains('forca-hide'))).toBe(
      true
    )
    expect(rowOf(1).querySelector('[data-forca-sum]')?.textContent).toContain('3')
    expect(JSON.parse(localStorage.getItem('forca-hn:fold:100') ?? '{}').ids).toEqual({
      '1': 'all',
      '5': 'all'
    })
    run(hackerNewsScript(options({ off: true })))
    expect(
      document.querySelector('[data-forca-hn-rail], [data-forca-sum], [data-forca-code]')
    ).toBeNull()
    expect(rowOf(1).className.trim()).toBe('athing comtr')
    expect(rowOf(5).classList.contains('coll')).toBe(true)
    expect(rowOf(6).classList.contains('noshow')).toBe(true)
    expect(rowOf(1).querySelector('.commtext')?.textContent).toBe('Use `grep -r` first.')
  })

  it('folds replies deeper than the fold setting behind a button', () => {
    open('https://news.ycombinator.com/item?id=100', page(THREAD.join('')))
    run(hackerNewsScript(options({ fold: 2 })))
    expect(rowOf(2).classList.contains('forca-shut')).toBe(false)
    expect(rowOf(3).classList.contains('forca-hide')).toBe(true)
    const more = rowOf(2).querySelector<HTMLElement>('button[data-forca-sum]')
    more?.click()
    expect(rowOf(3).classList.contains('forca-hide')).toBe(false)
  })

  it('marks comments new since the last visit, and the next visit sees them as read', () => {
    open('https://news.ycombinator.com/item?id=100', page(THREAD.join('')))
    run(hackerNewsScript(options()))
    expect(document.querySelector('.forca-new')).toBeNull()
    const later = [...THREAD.slice(0, 2), row(7, 1, 'zed', 'A new reply.'), ...THREAD.slice(2)]
    open('https://news.ycombinator.com/item?id=100', page(later.join('')))
    run(hackerNewsScript(options()))
    expect(rowOf(7).classList.contains('forca-new')).toBe(true)
    expect(document.querySelectorAll('.forca-new')).toHaveLength(1)
    expect(document.querySelector('[data-forca-hn-count]')?.textContent).toBe('7 comments · 1 new')
    // The same document run again (a setting changed) keeps the marks.
    run(hackerNewsScript(options({ fold: 3 })))
    expect(rowOf(7).classList.contains('forca-new')).toBe(true)
    open('https://news.ycombinator.com/item?id=100', page(later.join('')))
    run(hackerNewsScript(options()))
    expect(document.querySelector('.forca-new')).toBeNull()
  })

  it('moves with j and k, folds with Space, and skips folded comments', () => {
    open('https://news.ycombinator.com/item?id=100', page(THREAD.join('')))
    run(hackerNewsScript(options()))
    key('j')
    expect(rowOf(1).classList.contains('forca-current')).toBe(true)
    key(' ')
    expect(rowOf(2).classList.contains('forca-hide')).toBe(true)
    key('j')
    // 2 to 4 are folded under 1; 5 is next.
    expect(rowOf(5).classList.contains('forca-current')).toBe(true)
    key('k')
    expect(rowOf(1).classList.contains('forca-current')).toBe(true)
  })

  it('leaves keys alone while you type', () => {
    open(
      'https://news.ycombinator.com/item?id=100',
      page(`${THREAD.join('')}<textarea id="box"></textarea>`)
    )
    run(hackerNewsScript(options()))
    document
      .getElementById('box')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }))
    expect(document.querySelector('.forca-current')).toBeNull()
  })

  it('shows new comment counts on story lists and dims stories you read', () => {
    localStorage.setItem('forca-hn:seen:100', JSON.stringify({ at: 1, count: 5, ids: [] }))
    open(
      'https://news.ycombinator.com/news',
      `<table><tr class="athing submission" id="100"><td class="title"><span class="titleline"><a href="https://example.com">Why</a></span></td></tr>
      <tr><td class="subtext"><a href="item?id=100">2 hours ago</a> | <a href="item?id=100">9&nbsp;comments</a></td></tr>
      <tr class="athing submission" id="200"><td class="title"><span class="titleline"><a href="https://example.org">Other</a></span></td></tr>
      <tr><td class="subtext"><a href="item?id=200">12&nbsp;comments</a></td></tr></table>`
    )
    run(hackerNewsScript(options({ words: { ...words, newCount: '{{count}} new' } })))
    expect(rowOf(100).classList.contains('forca-visited')).toBe(true)
    expect(rowOf(200).classList.contains('forca-visited')).toBe(false)
    expect(document.querySelector('[data-forca-newcount]')?.textContent).toBe(' · 4 new')
  })

  it('reads only well-formed messages from the page', () => {
    expect(readHnMessage('forca-hn:{"type":"beside","url":"https://example.com/a"}')).toEqual({
      type: 'beside',
      url: 'https://example.com/a'
    })
    expect(readHnMessage('forca-hn:{"type":"beside","url":"javascript:alert(1)"}')).toBeNull()
    expect(readHnMessage('hello')).toBeNull()
  })
})
