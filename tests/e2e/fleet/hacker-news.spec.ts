import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { openPage } from './reading-shapes-helpers'

// Forca fork only (fleet/plans/hacker-news.md): the Hacker News tools on the live page. The browser's
// session answers https://news.ycombinator.com/ with small local pages that copy Hacker News's
// markup (not real content), so the recipe that matches by host runs as it would on the real site.

const HOST = 'https://news.ycombinator.com'
const TITLE = 'Why the web got dumber | Hacker News'

/** Runs `script` in the page whose address starts with `prefix`. */
function inPage(orca: Page, prefix: string, script: string): Promise<unknown> {
  return orca.evaluate(
    async ({ wanted, source }) => {
      const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
        (candidate) => {
          try {
            return candidate.getURL().startsWith(wanted)
          } catch {
            return false
          }
        }
      )
      return webview ? webview.executeJavaScript(source) : null
    },
    { wanted: prefix, source: script }
  )
}

const ITEM = `${HOST}/item?id=100`
const inThread = (orca: Page, script: string): Promise<unknown> => inPage(orca, ITEM, script)

test('the Hacker News tools work on the live page', async ({ orcaPage, electronApp }) => {
  // Builds and starts the app, then loads the thread, its second page and a list: longer than usual.
  test.setTimeout(240_000)
  await electronApp.evaluate(({ session }) => {
    const row = (id: number, depth: number, user: string, text: string): string =>
      `<tr class="athing comtr" id="${id}"><td><table border="0"><tr>
<td class="ind" indent="${depth}"><img src="s.gif" height="1" width="${depth * 40}"></td>
<td valign="top" class="votelinks"><a id="up_${id}" href="vote?id=${id}"><div class="votearrow"></div></a></td>
<td class="default"><div><span class="comhead"><a href="user?id=${user}" class="hnuser">${user}</a>
<span class="age" title="2026-12-15T11:00:00 1765796400"><a href="item?id=${id}">1 hour ago</a></span>
<span class="navs"> | <a href="#100" class="clicky">parent</a> <a class="togg clicky" href="javascript:void(0)">[–]</a></span>
</span></div><br><div class="comment"><div class="commtext c00">${text}</div>
<div class="reply"><p><font size="1"><u><a href="reply?id=${id}">reply</a></u></font></p></div></div></td></tr></table></td></tr>`
    // Which version of the thread the fake site serves: 2 adds one comment.
    Reflect.set(globalThis, 'hnVersion', 1)
    const version = (): unknown => Reflect.get(globalThis, 'hnVersion')
    const shell = (title: string, body: string): string =>
      `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>body{font:10pt Verdana,sans-serif;background:#f6f6ef}.commtext{font-size:9pt}</style></head>
<body><center><table id="hnmain" width="85%"><tr><td>${body}</td></tr></table></center></body></html>`
    const thread = (page: number): string => {
      if (page === 2) {
        return `<table class="comment-tree"><tbody>${row(9, 0, 'ivan', 'From the second page.')}${row(10, 1, 'judy', 'A reply on page two.')}</tbody></table>`
      }
      const fresh = version() === 2 ? row(11, 1, 'zed', 'A comment since your visit.') : ''
      const count = version() === 2 ? 11 : 10
      return `<table class="fatitem"><tr class="athing submission" id="100"><td class="title"><span class="titleline">
<a href="${'https://news.ycombinator.com'}/article">Why the web got dumber</a></span></td></tr>
<tr><td class="subtext"><span class="subline">by <a href="user?id=poster" class="hnuser">poster</a>
<a href="item?id=100">${count}&nbsp;comments</a></span></td></tr></table><br>
<table class="comment-tree"><tbody>
${row(1, 0, 'alice', 'Use `grep -r` first.')}${fresh}${row(2, 1, 'poster', 'Thanks, I agree.')}${row(3, 2, 'bob', 'Deeper.')}
${row(4, 0, 'carol', 'Second thread.')}${row(5, 1, 'dave', 'Reply to carol.')}
${row(6, 0, 'erin', 'Third thread.')}${row(7, 0, 'frank', 'Fourth thread.')}${row(8, 1, 'grace', 'Reply to frank.')}
</tbody></table><a href="item?id=100&amp;p=2" class="morelink" rel="next">More</a>`
    }
    const pages = (url: URL): string => {
      if (url.pathname === '/item') {
        return shell(
          'Why the web got dumber | Hacker News',
          thread(Number(url.searchParams.get('p') ?? 1))
        )
      }
      if (url.pathname === '/user') {
        return shell(
          'Profile',
          `<table><tr><td>user:</td><td>${url.searchParams.get('id')}</td></tr>
<tr><td>created:</td><td>March 3, 2011</td></tr><tr><td>karma:</td><td>1234</td></tr>
<tr><td>about:</td><td>Builds things.</td></tr></table>`
        )
      }
      if (url.pathname === '/news') {
        return shell(
          'Hacker News',
          `<table><tr class="athing submission" id="100"><td class="title"><span class="titleline">
<a href="https://news.ycombinator.com/article">Why the web got dumber</a></span></td></tr>
<tr><td class="subtext"><a href="item?id=100">12&nbsp;comments</a></td></tr></table>`
        )
      }
      return shell('The article', '<p>The article itself.</p>')
    }
    session.fromPartition('persist:orca-browser').protocol.handle('https', (request) => {
      const url = new URL(request.url)
      return new Response(url.host === 'news.ycombinator.com' ? pages(url) : 'not here', {
        headers: { 'content-type': 'text/html; charset=utf-8' }
      })
    })
  })

  await openPage(orcaPage, ITEM, TITLE)
  // The theme: bigger sans text, and the "More" page loaded into the thread.
  await expect
    .poll(() =>
      inThread(orcaPage, `getComputedStyle(document.querySelector('.commtext')).fontSize`)
    )
    .toBe('16px')
  await expect
    .poll(
      () => inThread(orcaPage, `document.querySelector('[data-forca-hn-count]')?.textContent`),
      { timeout: 15_000 }
    )
    .toBe('10 comments')
  expect(
    await inThread(orcaPage, `document.querySelectorAll('[data-forca-map-block]').length`)
  ).toBe(5)
  expect(
    await inThread(orcaPage, `document.querySelector('[data-forca-code] code')?.textContent`)
  ).toBe('grep -r')

  // The thread itself stays on screen while the tools work around it.
  expect(
    await inThread(orcaPage, `document.getElementById('1').getBoundingClientRect().height > 0`)
  ).toBe(true)

  // Keys: j picks the first comment, Space folds it, j skips what it hid.
  const press = (key: string): Promise<unknown> =>
    inThread(
      orcaPage,
      `document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, bubbles: true }))`
    )
  await press('j')
  expect(await inThread(orcaPage, `document.querySelector('.forca-current')?.id`)).toBe('1')
  await press(' ')
  expect(
    await inThread(orcaPage, `document.getElementById('2').classList.contains('forca-hide')`)
  ).toBe(true)
  await press('j')
  expect(await inThread(orcaPage, `document.querySelector('.forca-current')?.id`)).toBe('4')

  // A name shows the user's card, read from their profile page.
  await inThread(
    orcaPage,
    `document.querySelector('[id="4"] a.hnuser').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))`
  )
  await expect
    .poll(() =>
      inThread(
        orcaPage,
        `document.querySelector('[data-forca-hn-pop]:not([hidden])')?.textContent ?? ''`
      )
    )
    .toContain('1234 karma')

  // "Aa" turns one tool off for the site.
  await orcaPage.locator('[data-site-theme-button]:visible').click()
  await orcaPage.locator('[data-hn-tool="map"]').click()
  await expect
    .poll(() => inThread(orcaPage, `document.querySelectorAll('[data-forca-map-block]').length`))
    .toBe(0)
  await orcaPage.keyboard.press('Escape')

  // The article opens beside the comments.
  await inThread(
    orcaPage,
    `Array.from(document.querySelectorAll('[data-forca-hn-button]')).find((b) => b.textContent === 'Article beside').click()`
  )
  await expect
    .poll(() =>
      orcaPage.evaluate(() =>
        Object.values(window.__store!.getState().browserPagesByWorkspace)
          .flat()
          .some((candidate) => candidate.url === 'https://news.ycombinator.com/article')
      )
    )
    .toBe(true)

  // The next visit marks the one comment written since, and the list counts it.
  await electronApp.evaluate(() => {
    Reflect.set(globalThis, 'hnVersion', 2)
  })
  await inThread(orcaPage, 'location.reload()')
  await expect
    .poll(
      () =>
        inThread(
          orcaPage,
          `Array.from(document.querySelectorAll('.forca-new')).map((row) => row.id).join(',')`
        ),
      { timeout: 15_000 }
    )
    .toBe('11')
  await openPage(orcaPage, `${HOST}/news`, 'Hacker News')
  await expect
    .poll(() =>
      inPage(
        orcaPage,
        `${HOST}/news`,
        `document.querySelector('[data-forca-newcount]')?.textContent`
      )
    )
    .toBe(' · 1 new')
})
