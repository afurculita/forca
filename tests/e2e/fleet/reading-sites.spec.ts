import { createServer, type Server } from 'node:http'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { makeShapeStub, openPage, pickInMenu, setUpShapes, shot } from './reading-shapes-e2e-setup'

// Forca fork only (fleet/plans/reading-mode.md, step 3, "Per-site memory built"): leaving a page
// while in the reading view keeps its site, so the next readable page there opens in the view by
// itself; Esc stops that (a "Show as" pick stays until Auto); "Always for" in "Aa" shows and changes that; a "Show as" pick is
// kept for the site. All pages are on one local host. A fake `claude` answers with no plan.

const { wrapperPath, prompts } = makeShapeStub()
const SITES_KEY = 'forca.reading.sites.v1'
const HOST = '127.0.0.1'
const LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
const titleOf = (letter: string): string => `Harbor Notes ${letter.toUpperCase()}`

function article(letter: string, origin: string): string {
  const next = LETTERS[LETTERS.indexOf(letter) + 1] ?? 'a'
  const paragraphs = Array.from(
    { length: 8 },
    (_, index) =>
      `<p>${letter.toUpperCase()}${index + 1}. A slow walk along the harbor gives the mind room to ` +
      'settle, and the boats move at a pace that makes it easy to think one thought at a time. ' +
      `This paragraph is long enough to count as real text for the readable check, part ${index + 1}.</p>`
  ).join('\n')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${titleOf(letter)}</title>
<style>body{font:16px/1.5 sans-serif;max-width:760px;margin:0 auto;padding:24px 24px 1200px}</style>
</head><body><nav><a href="${origin}/index">Home</a></nav><main><article><h1>${titleOf(letter)}</h1>
${paragraphs}
<p>Next: <a href="${origin}/${next}">Read article ${next.toUpperCase()}</a> when you are ready.</p>
</article></main></body></html>`
}

function index(origin: string): string {
  const links = LETTERS.map((l) => `<li><a href="${origin}/${l}">${titleOf(l)}</a></li>`).join('')
  return `<!doctype html><html><head><meta charset="utf-8"><title>Harbor Notes</title></head>
<body><h1>Harbor Notes</h1><ul>${links}</ul></body></html>`
}

function serveSite(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const origin = `http://${request.headers.host ?? HOST}`
    const letter = (request.url ?? '/').slice(1)
    response.setHeader('content-type', 'text/html; charset=utf-8')
    response.end(LETTERS.includes(letter) ? article(letter, origin) : index(origin))
  })
  return new Promise((resolve) => {
    server.listen(0, HOST, () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://${HOST}:${port}` })
    })
  })
}

type StoredSite = { auto: boolean; shape?: string; at: number }

function storedSite(orca: Page): Promise<StoredSite | null> {
  return orca.evaluate(
    ({ key, host }) => {
      const raw = window.localStorage.getItem(key)
      const sites: Record<string, StoredSite> = raw ? JSON.parse(raw) : {}
      return sites[host] ?? null
    },
    { key: SITES_KEY, host: HOST }
  )
}

/** Sends the page whose address ends with `from` to `url`, as if the page itself went there. */
async function goInPage(orca: Page, from: string, url: string, title: string): Promise<void> {
  await orca.evaluate(
    async ({ part, target }) => {
      const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
        (candidate) => {
          try {
            return candidate.getURL().endsWith(part)
          } catch {
            return false
          }
        }
      )
      if (!webview) {
        throw new Error(`no page at ${part}`)
      }
      await webview.executeJavaScript(`location.href = ${JSON.stringify(target)}`, true)
    },
    { part: from, target: url }
  )
  await expect
    .poll(
      () =>
        orca.evaluate(
          (wanted) =>
            Object.values(window.__store!.getState().browserPagesByWorkspace)
              .flat()
              .some((page) => page.title === wanted && !page.loading),
          title
        ),
      { timeout: 20_000, message: `${title} did not load` }
    )
    .toBe(true)
}

async function setAppTheme(orca: Page, theme: 'light' | 'dark'): Promise<void> {
  await orca.evaluate((value) => window.__store!.getState().updateSettings({ theme: value }), theme)
}

test('a site read in the reading view opens that way next time', async ({ orcaPage }) => {
  test.setTimeout(240_000)
  const { server, base } = await serveSite()
  const button = orcaPage.locator('[data-reading-button]:visible')
  const view = orcaPage.locator('[data-reading-view]')
  const menu = orcaPage.locator('[data-reading-look-menu]')
  const siteSwitch = menu.locator('[data-reading-site-switch]')
  try {
    await setUpShapes(orcaPage, wrapperPath)
    await orcaPage.evaluate((key) => window.localStorage.removeItem(key), SITES_KEY)

    // A by hand. The site is not remembered yet, and the switch says so.
    await openPage(orcaPage, `${base}/a`, titleOf('a'))
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await button.click()
    await expect(view.locator('h1')).toHaveText(titleOf('a'))
    await view.locator('[data-reading-look-button]').click()
    await expect(menu).toContainText(`Always for ${HOST}`)
    await expect(siteSwitch).toHaveAttribute('aria-checked', 'false')
    await expect(menu.locator('[data-reading-look="shape-auto"]')).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await orcaPage.keyboard.press('Escape')
    await expect(menu).toHaveCount(0)
    expect(await storedSite(orcaPage)).toBeNull()

    // Following a link from the view keeps the site: B opens in the view by itself.
    await view.locator('a', { hasText: 'Read article B' }).click()
    await expect(view.locator('h1')).toHaveText(titleOf('b'), { timeout: 20_000 })
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(await storedSite(orcaPage)).toMatchObject({ auto: true })
    await expect.poll(() => prompts().length, { timeout: 30_000 }).toBe(2)

    // Esc on B forgets the site: C stays a normal page and nothing is sent to the model.
    await expect
      .poll(() =>
        orcaPage.evaluate(() => Boolean(document.activeElement?.closest('[data-reading-view]')))
      )
      .toBe(true)
    await orcaPage.keyboard.press('Escape')
    await expect(view).toHaveCount(0)
    expect(await storedSite(orcaPage)).toBeNull()
    await goInPage(orcaPage, '/b', `${base}/c`, titleOf('c'))
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await orcaPage.waitForTimeout(3500)
    await expect(view).toHaveCount(0)
    expect(prompts()).toHaveLength(2)

    // "Always for" turns the memory back on; light and dark shots of the menu.
    await button.click()
    await expect(view.locator('h1')).toHaveText(titleOf('c'))
    await setAppTheme(orcaPage, 'light')
    await view.locator('[data-reading-look-button]').click()
    await siteSwitch.click()
    await expect(siteSwitch).toHaveAttribute('aria-checked', 'true')
    expect(await storedSite(orcaPage)).toMatchObject({ auto: true })
    await shot(orcaPage, 'sites-menu-light.png')
    await orcaPage.keyboard.press('Escape')
    await pickInMenu(orcaPage, view, 'theme-dark')
    await setAppTheme(orcaPage, 'dark')
    await view.locator('[data-reading-look-button]').click()
    await expect(siteSwitch).toHaveAttribute('aria-checked', 'true')
    await shot(orcaPage, 'sites-menu-dark.png')
    await orcaPage.keyboard.press('Escape')
    await pickInMenu(orcaPage, view, 'theme-light')
    await setAppTheme(orcaPage, 'light')

    // The next article of the site opens in the view by itself.
    await openPage(orcaPage, `${base}/d`, titleOf('d'))
    await expect(view.locator('h1')).toHaveText(titleOf('d'), { timeout: 15_000 })
    // A, B, C and D each asked the model once; wait for D's call so the count is settled.
    await expect.poll(() => prompts().length, { timeout: 15_000 }).toBe(4)
    const sent = prompts().length

    // The site's front page has nothing to read: it stays normal, and nothing is sent.
    await openPage(orcaPage, `${base}/index`, 'Harbor Notes')
    await orcaPage.waitForTimeout(3500)
    await expect(view).toHaveCount(0)
    await expect(button).toHaveCount(0)
    expect(prompts()).toHaveLength(sent)

    // "Show as" product is kept for the site: the next page opens as product.
    await openPage(orcaPage, `${base}/e`, titleOf('e'))
    await expect(view.locator('h1')).toHaveText(titleOf('e'), { timeout: 15_000 })
    await pickInMenu(orcaPage, view, 'shape-product')
    await expect(view).toHaveAttribute('data-reading-shape', 'product')
    expect(await storedSite(orcaPage)).toMatchObject({ auto: true, shape: 'product' })
    await openPage(orcaPage, `${base}/f`, titleOf('f'))
    await expect(view.locator('h1')).toHaveText(titleOf('f'), { timeout: 15_000 })
    await expect(view).toHaveAttribute('data-reading-shape', 'product')
    await view.locator('[data-reading-look-button]').click()
    await expect(menu.locator('[data-reading-look="shape-product"]')).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await expect(menu.locator('[data-reading-look="shape-auto"]')).toHaveAttribute(
      'aria-pressed',
      'false'
    )
    await shot(orcaPage, 'sites-menu-product.png')
    await orcaPage.keyboard.press('Escape')

    // "Auto" clears it: back to the agent's choice (no plan here, so the plain view).
    await pickInMenu(orcaPage, view, 'shape-auto')
    await expect(view).toHaveAttribute('data-reading-shape', 'plain')
    expect(await storedSite(orcaPage)).toEqual({ auto: true, at: expect.any(Number) })
    await view.locator('[data-reading-look-button]').click()
    await expect(menu.locator('[data-reading-look="shape-plain"]')).toHaveAttribute(
      'data-reading-look-marked',
      ''
    )
    await orcaPage.keyboard.press('Escape')

    // The memory survives a reload of the app window.
    await pickInMenu(orcaPage, view, 'shape-product')
    await orcaPage.reload()
    await waitForSessionReady(orcaPage)
    expect(await storedSite(orcaPage)).toMatchObject({ auto: true, shape: 'product' })
    await openPage(orcaPage, `${base}/g`, titleOf('g'))
    await expect(view.locator('h1')).toHaveText(titleOf('g'), { timeout: 15_000 })
    await expect(view).toHaveAttribute('data-reading-shape', 'product')

    // Off stops the view opening by itself but keeps the pick; closing the tab while in the view
    // keeps the site again.
    await view.locator('[data-reading-look-button]').click()
    await siteSwitch.click()
    await expect(siteSwitch).toHaveAttribute('aria-checked', 'false')
    expect(await storedSite(orcaPage)).toMatchObject({ auto: false, shape: 'product' })
    await orcaPage.keyboard.press('Escape')
    await expect(view).toHaveAttribute('data-reading-shape', 'product')
    // Esc leaves on purpose: the view closes, the pick stays for the site.
    await expect
      .poll(() =>
        orcaPage.evaluate(() => Boolean(document.activeElement?.closest('[data-reading-view]')))
      )
      .toBe(true)
    await orcaPage.keyboard.press('Escape')
    await expect(view).toHaveCount(0)
    expect(await storedSite(orcaPage)).toMatchObject({ auto: false, shape: 'product' })
    await button.click()
    await expect(view).toHaveAttribute('data-reading-shape', 'product')
    await orcaPage.evaluate((wanted) => {
      const state = window.__store!.getState()
      const tabId = Object.entries(state.browserPagesByWorkspace).find(([, pages]) =>
        pages.some((page) => page.title === wanted)
      )?.[0]
      if (tabId) {
        state.closeBrowserTab(tabId)
      }
    }, titleOf('g'))
    await expect.poll(() => storedSite(orcaPage)).toMatchObject({ auto: true })
  } finally {
    server.close()
  }
})
