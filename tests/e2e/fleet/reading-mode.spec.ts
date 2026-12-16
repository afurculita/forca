import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (fleet/plans/reading-mode.md, step 1): the local reading view of a web page.
// A local server serves an article (with nav, ads and a footer around it) and a page with nothing
// to read. No model is called: opening the view asks for the agent's layout (step 2), and a fake
// `claude` answers with no plan, so the local view is what shows.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

const stubRoot = mkdtempSync(path.join(tmpdir(), 'forca-reading-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'reading-plan-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'calls.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

const PARAGRAPH = (n: number): string =>
  `<p>P${n}. Reading on a screen is easier when the page gets out of the way. ` +
  'Good type, a calm column and nothing that moves let the words carry the meaning. ' +
  'This paragraph is long enough to count as real text for the readable check, and it repeats ' +
  `its idea so the article has some length to scroll through, part ${n}.</p>`

const ARTICLE = `<!doctype html><html><head><title>The Quiet Art of Reading | Field Notes</title>
<meta property="og:site_name" content="Field Notes">
<meta name="author" content="Ada Example">
<meta property="article:published_time" content="2026-03-04T10:00:00Z">
<style>body{font:16px sans-serif;margin:0;padding-bottom:3000px}nav,aside{background:#eee;padding:8px}</style></head>
<body><nav class="site-nav"><a href="/">Home</a> <a href="/shop">Shop NAVTEXT</a></nav>
<aside class="ad sponsored">Buy the gadget now ADTEXT</aside>
<main><article><h1>The Quiet Art of Reading</h1>
${[1, 2, 3, 4].map(PARAGRAPH).join('\n')}
<h2>Making room for words</h2>
${[5, 6, 7, 8].map(PARAGRAPH).join('\n')}
<ul><li>Keep lines short</li><li>Use a calm serif</li></ul>
<pre>const column = '68ch'</pre>
<p>See <a href="https://example.com/more">the longer guide</a> for more.</p>
${[9, 10, 11, 12, 13, 14].map(PARAGRAPH).join('\n')}
</article></main>
<footer>Copyright Field Notes FOOTERTEXT</footer></body></html>`

const PLAIN = `<!doctype html><title>Sign in</title><form><input name="user"><button>Go</button></form>`

function servePages(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(request.url?.startsWith('/article') ? ARTICLE : PLAIN)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

async function openPage(page: Page, url: string, title: string): Promise<void> {
  await page.evaluate((target) => {
    const state = window.__store!.getState()
    state.createBrowserTab(state.activeWorktreeId ?? '', target, {
      browserRuntimeEnvironmentId: null
    })
  }, url)
  await expect
    .poll(
      () =>
        page.evaluate(
          (wanted) =>
            Object.values(window.__store!.getState().browserPagesByWorkspace)
              .flat()
              .some((candidate) => candidate.title === wanted && !candidate.loading),
          title
        ),
      { timeout: 20_000, message: `${title} did not load` }
    )
    .toBe(true)
}

/** Runs `expression` in the article's page. */
function inArticle<T>(page: Page, expression: string): Promise<T> {
  return page.evaluate(async (expr) => {
    const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
      (candidate) => {
        try {
          return candidate.getURL().includes('/article')
        } catch {
          return false
        }
      }
    )
    if (!webview) {
      throw new Error('the article page is not loaded')
    }
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the test gives each expression's JSON shape.
    return (await webview.executeJavaScript(expr, true)) as T
  }, expression)
}

async function shot(page: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await page.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

test('reading mode shows a clean view of an article page', async ({ orcaPage }) => {
  const { server, base } = await servePages()
  const button = orcaPage.locator('[data-reading-button]:visible')
  const view = orcaPage.locator('[data-reading-view]')
  try {
    await waitForSessionReady(orcaPage)
    await orcaPage.evaluate(async (claude) => {
      window.localStorage.removeItem('forca.reading.look')
      await window.__store!.getState().updateSettings({ agentCmdOverrides: { claude } })
    }, wrapperPath)

    // A page with nothing to read gets no book, even after the late second check.
    await openPage(orcaPage, `${base}/plain`, 'Sign in')
    await orcaPage.waitForTimeout(3500)
    await expect(button).toHaveCount(0)
    await shot(orcaPage, 'reading-plain-no-book.png')

    // The article gets the book.
    await openPage(orcaPage, `${base}/article`, 'The Quiet Art of Reading | Field Notes')
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    await shot(orcaPage, 'reading-article-page.png')

    // Scroll the page to P8, then open: the view starts at P8.
    const p8Top = await inArticle<number>(
      orcaPage,
      `(() => { const p = [...document.querySelectorAll('p')].find((n) => n.textContent.startsWith('P8.')); window.scrollTo(0, p.getBoundingClientRect().top + scrollY); return Math.round(p.getBoundingClientRect().top + scrollY) })()`
    )
    expect(p8Top).toBeGreaterThan(200)
    await button.click()
    await expect(view).toBeVisible()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(view.locator('h1')).toHaveText('The Quiet Art of Reading')
    await expect(view.locator('[data-reading-header]')).toContainText('Field Notes')
    await expect(view.locator('[data-reading-header]')).toContainText('min read')
    expect(await view.locator('p[data-reading-block]').count()).toBeGreaterThanOrEqual(14)
    await expect(view.locator('li')).toHaveCount(2)
    await expect(view.locator('pre')).toContainText("const column = '68ch'")
    await expect(view.locator('a[href="https://example.com/more"]')).toHaveText('the longer guide')
    const viewText = (await view.textContent()) ?? ''
    for (const chrome of ['NAVTEXT', 'ADTEXT', 'FOOTERTEXT']) {
      expect(viewText).not.toContain(chrome)
    }
    await expect(view.locator('[data-reading-progress]')).toContainText('%')
    const firstShown = await view.evaluate((root) => {
      const scroller = root.querySelector<HTMLElement>('.overflow-y-auto')
      const blocks = Array.from(root.querySelectorAll<HTMLElement>('[data-reading-block]'))
      const line = (scroller?.scrollTop ?? 0) + 33
      return blocks.findLast((block) => block.offsetTop <= line)?.textContent ?? ''
    })
    expect(firstShown.startsWith('P8.')).toBe(true)
    await shot(orcaPage, 'reading-view-light.png')

    // Esc leaves; the page sits at the block that was being read.
    await orcaPage.keyboard.press('Escape')
    await expect(view).toHaveCount(0)
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    await expect
      .poll(() => inArticle<number>(orcaPage, 'Math.round(window.scrollY)'))
      .toBeGreaterThan(p8Top - 4)
    expect(await inArticle<number>(orcaPage, 'Math.round(window.scrollY)')).toBeLessThan(p8Top + 4)

    // ⌥R opens and closes it.
    await orcaPage.keyboard.press('Alt+R')
    await expect(view).toBeVisible()
    await orcaPage.keyboard.press('Alt+R')
    await expect(view).toHaveCount(0)
    await orcaPage.keyboard.press('Alt+R')
    await expect(view).toBeVisible()

    // Aa: the theme changes at once and is kept for the next page view.
    await view.locator('[data-reading-look-button]').click()
    const menu = orcaPage.locator('[data-reading-look-menu]')
    await expect(menu).toBeVisible()
    await menu.locator('[data-reading-look="theme-sepia"]').click()
    await menu.locator('[data-reading-look="size-up"]').click()
    await expect(view).toHaveAttribute('data-reading-theme', 'sepia')
    await shot(orcaPage, 'reading-view-sepia-menu.png')
    await orcaPage.keyboard.press('Escape')
    await expect(menu).toHaveCount(0)
    await expect(view).toBeVisible()
    // Closing the menu hands the keys back to the view, so the next Esc leaves it.
    await expect
      .poll(() =>
        orcaPage.evaluate(() => Boolean(document.activeElement?.closest('[data-reading-view]')))
      )
      .toBe(true)
    await orcaPage.keyboard.press('Escape')
    await expect(view).toHaveCount(0)
    const stored = await orcaPage.evaluate(() => window.localStorage.getItem('forca.reading.look'))
    expect(JSON.parse(stored ?? '{}')).toMatchObject({ theme: 'sepia', size: 20 })
    await button.click()
    await expect(view).toHaveAttribute('data-reading-theme', 'sepia')

    await view.locator('[data-reading-look-button]').click()
    await orcaPage.locator('[data-reading-look="theme-dark"]').click()
    await orcaPage.keyboard.press('Escape')
    await expect(view).toHaveAttribute('data-reading-theme', 'dark')
    await shot(orcaPage, 'reading-view-dark.png')
    await view.evaluate((root) => root.querySelector('.overflow-y-auto')?.scrollTo(0, 0))
    await shot(orcaPage, 'reading-view-dark-header.png')
  } finally {
    await orcaPage
      .evaluate(() => window.localStorage.removeItem('forca.reading.look'))
      .catch(() => undefined)
    server.close()
  }
})
