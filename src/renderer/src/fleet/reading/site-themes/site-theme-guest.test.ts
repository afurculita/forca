// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { hackerNewsExtrasInGuest, type HackerNewsExtras } from './site-theme-guest'

function row(id: string, depth: number, user: string): string {
  return `<tr class="athing comtr" id="${id}"><td><table><tr>
    <td class="ind" indent="${depth}"></td>
    <td class="default"><span class="comhead"><a class="hnuser">${user}</a></span>
    <div class="comment"><div class="commtext c00">text ${id}</div></div></td>
  </tr></table></td></tr>`
}

const PAGE = `
<table class="fatitem"><tr><td><a class="hnuser">op</a></td></tr></table>
<table class="comment-tree">
  ${row('a', 0, 'x')}${row('b', 1, 'op')}${row('c', 2, 'y')}${row('d', 3, 'z')}${row('e', 1, 'w')}
  ${row('f', 0, 'v')}
</table>`

const OPTIONS: HackerNewsExtras = {
  fold: 2,
  markPoster: true,
  more: '{{count}} more replies',
  less: 'Hide replies'
}

const folded = (): string[] =>
  Array.from(document.querySelectorAll('tr.forca-folded')).map((element) => element.id)

describe('hackerNewsExtrasInGuest', () => {
  it('folds replies below the line behind a button that opens them', () => {
    document.body.innerHTML = PAGE
    expect(hackerNewsExtrasInGuest(document, OPTIONS)).toBe(1)
    expect(folded()).toEqual(['c', 'd'])
    const button = document.querySelector<HTMLButtonElement>('#b button[data-forca-fold]')
    expect(button?.textContent).toBe('▸ 2 more replies')
    button?.click()
    expect(folded()).toEqual([])
    expect(button?.textContent).toBe('▾ Hide replies')
    button?.click()
    expect(folded()).toEqual(['c', 'd'])
  })

  it("marks the poster's comments", () => {
    document.body.innerHTML = PAGE
    hackerNewsExtrasInGuest(document, OPTIONS)
    const marked = Array.from(document.querySelectorAll('.forca-poster')).map(
      (element) => element.closest('tr.comtr')?.id
    )
    expect(marked).toEqual(['b'])
  })

  it('undoes itself when run again with nothing on', () => {
    document.body.innerHTML = PAGE
    hackerNewsExtrasInGuest(document, OPTIONS)
    hackerNewsExtrasInGuest(document, { ...OPTIONS, fold: 0, markPoster: false })
    expect(folded()).toEqual([])
    expect(document.querySelector('[data-forca-fold], .forca-poster')).toBeNull()
  })

  it('runs as plain source text in a page', () => {
    document.body.innerHTML = PAGE
    const source = `(${hackerNewsExtrasInGuest.toString()})(document, ${JSON.stringify(OPTIONS)})`
    // oxlint-disable-next-line no-eval -- the guest script is source text by design.
    expect((0, eval)(source)).toBe(1)
  })
})
