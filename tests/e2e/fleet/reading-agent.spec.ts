import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (fleet/plans/reading-mode.md, step 2): the agent arranges the reading view. A
// fake `claude` answers with a fixed plan built from the real block ids; no model is called.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

const stubRoot = mkdtempSync(path.join(tmpdir(), 'forca-reading-plan-'))
const stubLog = path.join(stubRoot, 'claude-reading-plan.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'reading-plan-stub.cjs')
  )} ${JSON.stringify(stubLog)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

function prompts(): string[] {
  if (!existsSync(stubLog)) {
    return []
  }
  return readFileSync(stubLog, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => (JSON.parse(line) as { prompt: string }).prompt)
}

const PARAGRAPH = (n: number): string =>
  `<p>P${n}. Reading on a screen is easier when the page gets out of the way. ` +
  'Good type, a calm column and nothing that moves let the words carry the meaning. ' +
  'This paragraph is long enough to count as real text for the readable check, and it repeats ' +
  `its idea so the article has some length to scroll through, part ${n}.</p>`

const page = (title: string): string => `<!doctype html><html><head><title>${title}</title>
<style>body{font:16px sans-serif;margin:0;min-height:6000px}</style></head>
<body><main><article><h1>${title}</h1>
${[1, 2, 3].map(PARAGRAPH).join('\n')}
<p>Share this post with your friends on every network HIDEME.</p>
<h2>First part</h2>
${[4, 5, 6].map(PARAGRAPH).join('\n')}
<p>+1 FOLDME same here, thanks a lot for writing this.</p>
<p>+1 FOLDME me too, this helped me with my own blog.</p>
<p>+1 FOLDME agreed, bookmarking this page for later.</p>
<h2>Second part</h2>
${[7, 8, 9].map(PARAGRAPH).join('\n')}
<pre>npm install calm-pages</pre>
${[10, 11, 12].map(PARAGRAPH).join('\n')}
<h2>Third part</h2>
${Array.from({ length: 18 }, (_, index) => PARAGRAPH(13 + index)).join('\n')}
</article></main></body></html>`

function servePages(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(
      request.url?.startsWith('/broken') ? page('A Page the Agent Fails') : page('Notes on Calm')
    )
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

async function openPage(orca: Page, url: string, title: string): Promise<void> {
  await orca.evaluate((target) => {
    const state = window.__store!.getState()
    state.createBrowserTab(state.activeWorktreeId ?? '', target, {
      browserRuntimeEnvironmentId: null
    })
  }, url)
  await expect
    .poll(
      () =>
        orca.evaluate(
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

/** Scrolls the page whose address holds `part` to the paragraph starting with `prefix`. */
function scrollPageTo(orca: Page, part: string, prefix: string): Promise<number> {
  return orca.evaluate(
    async ({ part: wanted, prefix: start }) => {
      const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
        (candidate) => {
          try {
            return candidate.getURL().includes(wanted)
          } catch {
            return false
          }
        }
      )
      if (!webview) {
        throw new Error(`no page at ${wanted}`)
      }
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the script returns a number.
      return (await webview.executeJavaScript(
        `(() => { const p = [...document.querySelectorAll('p')].find((n) => n.textContent.startsWith(${JSON.stringify(start)})); window.scrollTo(0, p.getBoundingClientRect().top + scrollY); return Math.round(scrollY) })()`,
        true
      )) as number
    },
    { part, prefix }
  )
}

/** Where the paragraph starting with `prefix` sits below the view's top edge, in px. */
function screenOffset(view: Locator, prefix: string): Promise<number> {
  return view.evaluate((root, start) => {
    const scroller = root.querySelector<HTMLElement>('[data-reading-scroller]')
    const block = Array.from(root.querySelectorAll<HTMLElement>('p[data-reading-block]')).find(
      (node) => node.textContent?.startsWith(start)
    )
    if (!scroller || !block) {
      return Number.NaN
    }
    return Math.round(block.getBoundingClientRect().top - scroller.getBoundingClientRect().top)
  }, prefix)
}

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

test('the agent arranges the reading view without moving the line being read', async ({
  orcaPage
}) => {
  const { server, base } = await servePages()
  const button = orcaPage.locator('[data-reading-button]:visible')
  const view = orcaPage.locator('[data-reading-view]')
  try {
    await waitForSessionReady(orcaPage)
    await orcaPage.evaluate(async (claude) => {
      window.localStorage.removeItem('forca.reading.plans')
      await window.__store!.getState().updateSettings({ agentCmdOverrides: { claude } })
    }, wrapperPath)

    await openPage(orcaPage, `${base}/shaped`, 'Notes on Calm')
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    // Privacy: no page text goes to the model before the view opens.
    expect(prompts()).toHaveLength(0)

    // Open in the middle of the page: the local view shows at once, with the thin line under the book.
    expect(await scrollPageTo(orcaPage, '/shaped', 'P10.')).toBeGreaterThan(500)
    await button.click()
    await expect(view).toBeVisible()
    await expect(orcaPage.locator('[data-reading-shaping]')).toHaveCount(1)
    await expect(view).toHaveAttribute('data-reading-shape', 'plain')
    await expect(view).toContainText('HIDEME')
    const before = await screenOffset(view, 'P10.')
    expect(before).toBeGreaterThanOrEqual(0)
    expect(before).toBeLessThan(120)
    await shot(orcaPage, 'reading2-local-shaping.png')
    const line = await orcaPage.locator('[data-reading-shaping]').boundingBox()
    expect(line?.height).toBe(2)
    if (SCREENSHOTS && line) {
      await orcaPage.screenshot({
        path: path.join(SCREENSHOTS, 'reading2-shaping-line.png'),
        clip: { x: line.x - 40, y: line.y - 30, width: 120, height: 45 }
      })
    }

    // The plan arrives: summary, outline, a fold, a hidden block, and P10 has not moved.
    await expect(view).toHaveAttribute('data-reading-planned', '', { timeout: 30_000 })
    await expect(orcaPage.locator('[data-reading-shaping]')).toHaveCount(0)
    await expect(view).toHaveAttribute('data-reading-shape', 'article')
    const after = await screenOffset(view, 'P10.')
    expect(Math.abs(after - before)).toBeLessThanOrEqual(2)
    expect(prompts()).toHaveLength(1)
    const [prompt = ''] = prompts()
    expect(prompt).toContain(`Address: ${base}/shaped`)
    expect(prompt).toMatch(/^b\d+ \| para \| \d+ \| P1\. Reading/m)
    await expect(view).not.toContainText('HIDEME')
    const fold = view.locator('[data-reading-fold]')
    await expect(fold).toHaveCount(1)
    await expect(fold.locator('summary')).toHaveText('3 +1 replies')
    await expect(fold.locator('p').first()).toBeHidden()
    await shot(orcaPage, 'reading2-planned-middle.png')

    // The AI summary is marked as such, and its bullets go to their source blocks.
    await view.locator('[data-reading-scroller]').evaluate((node) => node.scrollTo(0, 0))
    const summary = view.locator('[data-reading-summary]')
    await expect(summary.locator('[data-reading-ai]')).toHaveText('AI summary')
    const bullets = summary.locator('[data-reading-summary-item]')
    await expect(bullets).toHaveCount(2)
    const outline = view.locator('[data-reading-outline="contents"]')
    await expect(outline).toBeVisible()
    await shot(orcaPage, 'reading2-planned-top.png')
    await bullets.nth(1).click()
    await expect.poll(() => screenOffset(view, 'P12.'), { timeout: 5000 }).toBeLessThan(60)
    expect(await screenOffset(view, 'P12.')).toBeGreaterThanOrEqual(0)

    // The outline lists the headings and goes to them.
    await view.locator('[data-reading-scroller]').evaluate((node) => node.scrollTo(0, 0))
    await outline.locator('summary').click()
    await expect(outline.locator('[data-reading-outline-item]')).toHaveText([
      'First part',
      'Second part',
      'Third part'
    ])
    await expect(outline.locator('[data-reading-outline-item]').first()).toBeVisible()
    await orcaPage.waitForTimeout(400)
    await shot(orcaPage, 'reading2-outline-open.png')
    await outline.locator('[data-reading-outline-item]').nth(2).click()
    await expect.poll(() => screenOffset(view, 'P13.'), { timeout: 5000 }).toBeLessThan(200)

    // "Show as" in Aa: docs pins the outline and puts Copy on code.
    await view.locator('[data-reading-look-button]').click()
    await orcaPage.locator('[data-reading-look="shape-docs"]').click()
    await orcaPage.keyboard.press('Escape')
    await expect(view).toHaveAttribute('data-reading-shape', 'docs')
    await expect(view.locator('[data-reading-pinned]:visible')).toHaveCount(1)
    await expect(view.locator('[data-reading-copy]')).toHaveCount(1)
    await view.locator('[data-reading-scroller]').evaluate((node) => node.scrollTo(0, 0))
    await orcaPage.waitForTimeout(500)
    await shot(orcaPage, 'reading2-docs.png')

    // Cache: leaving and opening again applies the plan at once, with no new model call.
    // The "Show as" pick stays for the site until "Auto" clears it.
    await orcaPage.keyboard.press('Escape')
    await expect(view).toHaveCount(0)
    await button.click()
    await expect(view).toHaveAttribute('data-reading-planned', '')
    await expect(view).toHaveAttribute('data-reading-shape', 'docs')
    await view.locator('[data-reading-look-button]').click()
    await orcaPage.locator('[data-reading-look="shape-auto"]').click()
    await orcaPage.keyboard.press('Escape')
    await expect(view).toHaveAttribute('data-reading-shape', 'article')
    await expect(orcaPage.locator('[data-reading-shaping]')).toHaveCount(0)
    await orcaPage.waitForTimeout(500)
    expect(prompts()).toHaveLength(1)
    const stored = await orcaPage.evaluate(() => window.localStorage.getItem('forca.reading.plans'))
    expect(JSON.parse(stored ?? '[]')).toHaveLength(1)
    await orcaPage.keyboard.press('Escape')

    // A failed agent: the local view stays, with no error and no retry.
    await openPage(orcaPage, `${base}/broken`, 'A Page the Agent Fails')
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await button.click()
    await expect(view).toBeVisible()
    await expect.poll(() => prompts().length >= 2, { timeout: 15_000 }).toBe(true)
    await expect(orcaPage.locator('[data-reading-shaping]')).toHaveCount(0, { timeout: 15_000 })
    await expect(view).toHaveAttribute('data-reading-shape', 'plain')
    await expect(view).not.toHaveAttribute('data-reading-planned', '')
    await expect(view.locator('[data-reading-summary]')).toHaveCount(0)
    await expect(view).toContainText('HIDEME')
    const viewText = ((await view.textContent()) ?? '').toLowerCase()
    expect(viewText).not.toContain('error')
    expect(viewText).not.toContain('retry')
    await shot(orcaPage, 'reading2-failed-local.png')
  } finally {
    server.close()
  }
})
