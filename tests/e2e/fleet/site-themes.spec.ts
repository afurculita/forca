import { createServer, type Server } from 'node:http'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { openPage } from './reading-shapes-e2e-setup'

// Forca fork only (fleet/plans/site-themes.md): the general site theme, turned on for a site from
// the ⋯ menu, restyles the live page; "Aa" in the address bar changes its look for the site; the
// look stays after the page loads again; "Original" takes it off. Recipe sites (Hacker News, Reddit,
// GitHub) match by host, so they are covered by unit tests on their CSS and page script.

const SITES_KEY = 'forca.reading.sites.v1'
const HOST = '127.0.0.1'
const TITLE = 'Quiet Pages'

/** How long the slow page's script keeps the page loading. */
const STALL_MS = 4000

/**
 * `slow`: the page then holds its parser on a script that takes `STALL_MS`, and notes its text size
 * part way through, long before the page has loaded.
 */
function page(slow = false): string {
  const paragraphs = Array.from(
    { length: 4 },
    (_, index) => `<p>Paragraph ${index + 1} of a plain page with small text on it.</p>`
  ).join('\n')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${TITLE}</title>
<style>body{font:15px/1.4 sans-serif;background:#ffffff;margin:24px}</style>
</head><body><h1>${TITLE}</h1>${paragraphs}${slow ? STALL : ''}</body></html>`
}

const STALL = `<script>setTimeout(() => {
  window.earlySize = getComputedStyle(document.querySelector('p')).fontSize
}, ${STALL_MS / 4})</script><script src="/stall.js"></script>`

function serve(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    if (request.url === '/stall.js') {
      response.setHeader('content-type', 'text/javascript')
      setTimeout(() => response.end(''), STALL_MS)
      return
    }
    response.setHeader('content-type', 'text/html; charset=utf-8')
    response.end(page(request.url === '/slow'))
  })
  return new Promise((resolve) => {
    server.listen(0, HOST, () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://${HOST}:${port}` })
    })
  })
}

/** Runs `script` in the page whose address starts with `base`. */
function inPage(orca: Page, base: string, script: string): Promise<unknown> {
  return orca.evaluate(
    async ({ prefix, source }) => {
      const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
        (candidate) => {
          try {
            return candidate.getURL().startsWith(prefix)
          } catch {
            return false
          }
        }
      )
      return webview ? webview.executeJavaScript(source) : null
    },
    { prefix: base, source: script }
  )
}

const textSize = (orca: Page, base: string): Promise<unknown> =>
  inPage(orca, base, `getComputedStyle(document.querySelector('p')).fontSize`)
const pageBackground = (orca: Page, base: string): Promise<unknown> =>
  inPage(orca, base, `getComputedStyle(document.body).backgroundColor`)

test('a site theme restyles the live page and keeps its look per site', async ({ orcaPage }) => {
  // Builds and starts the app, then loads the page three times: longer than the default.
  test.setTimeout(180_000)
  const { server, base } = await serve()
  const button = orcaPage.locator('[data-site-theme-button]:visible')
  const menu = orcaPage.locator('[data-site-theme-menu]')
  try {
    await orcaPage.evaluate((key) => window.localStorage.removeItem(key), SITES_KEY)
    await openPage(orcaPage, `${base}/`, TITLE)
    await expect.poll(() => textSize(orcaPage, base)).toBe('15px')
    // A site with no recipe has no "Aa" until its theme is turned on.
    await expect(button).toHaveCount(0)

    await orcaPage.getByRole('button', { name: 'Browser menu' }).locator('visible=true').click()
    await orcaPage.getByRole('menuitemcheckbox', { name: 'Site theme' }).click()
    await expect.poll(() => textSize(orcaPage, base), { timeout: 10_000 }).toBe('18px')
    await expect(button).toHaveAttribute('aria-pressed', 'true')

    await button.click()
    await expect(menu).toContainText(`Show ${HOST}`)
    await menu.locator('[data-site-theme="size-up"]').click()
    await expect.poll(() => textSize(orcaPage, base)).toBe('19px')
    await menu.locator('[data-site-theme="colors-dark"]').click()
    await expect.poll(() => pageBackground(orcaPage, base)).toBe('rgb(28, 28, 30)')
    await orcaPage.keyboard.press('Escape')
    await expect(menu).toHaveCount(0)

    // A new document drops inserted styles; the theme goes back in after the load.
    await inPage(orcaPage, base, 'location.reload()')
    await expect.poll(() => textSize(orcaPage, base), { timeout: 20_000 }).toBe('19px')
    await expect.poll(() => pageBackground(orcaPage, base)).toBe('rgb(28, 28, 30)')

    // The theme is in at document start: it is on while the page is still loading (LOCAL-340).
    await inPage(orcaPage, base, `location.href = '${base}/slow'`)
    await expect
      .poll(() => inPage(orcaPage, base, 'window.earlySize ?? null'), { timeout: 20_000 })
      .toBe('19px')

    // "Original" takes the theme off and remembers that for the site; the look stays kept.
    await button.click()
    await menu.locator('[data-reading-look="site-mode-original"]').click()
    await expect.poll(() => textSize(orcaPage, base)).toBe('15px')
    await expect.poll(() => pageBackground(orcaPage, base)).toBe('rgb(255, 255, 255)')
    const stored = await orcaPage.evaluate(
      ({ key, host }) => JSON.parse(window.localStorage.getItem(key) ?? '{}')[host] ?? null,
      { key: SITES_KEY, host: HOST }
    )
    expect(stored).toMatchObject({ auto: false, theme: false, look: { size: 19, colors: 'dark' } })
  } finally {
    server.close()
  }
})
