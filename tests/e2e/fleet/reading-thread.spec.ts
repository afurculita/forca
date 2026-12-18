import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { HN_TITLE, REDDIT_TITLE, serveThreadPages } from './reading-thread-pages'

// Forca fork only (fleet/plans/reading-mode.md, "Threads built"): discussion pages read as a
// comment tree. Local pages copy Hacker News and Reddit markup; a fake `claude` answers the plan.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

const stubRoot = mkdtempSync(path.join(tmpdir(), 'forca-reading-thread-'))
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
  return existsSync(stubLog)
    ? readFileSync(stubLog, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => (JSON.parse(line) as { prompt: string }).prompt)
    : []
}

async function setUp(orca: Page): Promise<void> {
  await waitForSessionReady(orca)
  await orca.evaluate(async (claude) => {
    window.localStorage.removeItem('forca.reading.plans')
    await window.__store!.getState().updateSettings({ agentCmdOverrides: { claude } })
  }, wrapperPath)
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

/** Runs a script in the page whose address holds `part`. */
function inPage(orca: Page, part: string, script: string): Promise<number> {
  return orca.evaluate(
    async ({ part: wanted, script: source }) => {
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
      // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the scripts return numbers.
      return (await webview.executeJavaScript(source, true)) as number
    },
    { part, script }
  )
}

/** A comment in the view, by the "C<n>." its text starts with. */
const comment = (view: Locator, n: number): Locator =>
  view.locator('[data-thread-comment]', { hasText: `C${n}. ` })

/** Comment n, for `has:` filters (relative to the outer locator). */
const commentInside = (orca: Page, n: number): Locator =>
  orca.locator('[data-thread-comment]', { hasText: `C${n}. ` })

/** Where comment n sits below the view's top edge, in px; NaN when it is not drawn. */
function offset(view: Locator, n: number): Promise<number> {
  return view.evaluate((root, wanted) => {
    const scroller = root.querySelector<HTMLElement>('[data-reading-scroller]')
    const node = Array.from(
      root.querySelectorAll<HTMLElement>('[data-thread-tree] [data-thread-comment]')
    ).find((candidate) =>
      candidate.querySelector('[data-thread-text]')?.textContent?.startsWith(`C${wanted}. `)
    )
    if (!scroller || !node || node.getClientRects().length === 0) {
      return Number.NaN
    }
    return Math.round(node.getBoundingClientRect().top - scroller.getBoundingClientRect().top)
  }, n)
}

/** Scrolls the view so comment n sits `at` px below its top edge. */
async function scrollViewTo(view: Locator, n: number, at: number): Promise<void> {
  const now = await offset(view, n)
  await view
    .locator('[data-reading-scroller]')
    .evaluate(
      (node, by) => node.scrollTo({ top: node.scrollTop + by, behavior: 'instant' }),
      now - at
    )
  await expect.poll(async () => Math.abs((await offset(view, n)) - at)).toBeLessThanOrEqual(2)
}

/**
 * Waits until the view has not scrolled for 300 ms. A summary jump scrolls smoothly and then puts
 * its block right when the scroll ends (reading-anchor.ts); a test scroll made before that would be
 * undone by it.
 */
async function scrollSettled(view: Locator): Promise<void> {
  await view.locator('[data-reading-scroller]').evaluate(
    (node) =>
      new Promise<void>((resolve) => {
        let timer = window.setTimeout(done, 300)
        function onScroll(): void {
          window.clearTimeout(timer)
          timer = window.setTimeout(done, 300)
        }
        function done(): void {
          node.removeEventListener('scroll', onScroll)
          resolve()
        }
        node.addEventListener('scroll', onScroll)
      })
  )
}

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

test('a Hacker News thread reads as a calm comment tree', async ({ orcaPage }) => {
  const { server, base } = await serveThreadPages()
  const button = orcaPage.locator('[data-reading-button]:visible')
  const view = orcaPage.locator('[data-reading-view]')
  const scroller = view.locator('[data-reading-scroller]')
  try {
    await setUp(orcaPage)
    await openPage(orcaPage, `${base}/hn/item?id=100`, `${HN_TITLE} | Hacker News`)
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await shot(orcaPage, 'thread-hn-site.png')

    // Open with the page at C15: the thread shows at once, at C15, while the plan is made.
    const c15Row = await inPage(
      orcaPage,
      '/hn/',
      `(() => { const r = document.getElementById('1015'); window.scrollTo(0, r.getBoundingClientRect().top + scrollY); return Math.round(scrollY) })()`
    )
    expect(c15Row).toBeGreaterThan(500)
    await button.click()
    await expect(view).toHaveAttribute('data-reading-shape', 'thread')
    await expect(orcaPage.locator('[data-reading-shaping]')).toHaveCount(1)
    const opened = await offset(view, 15)
    expect(opened).toBeGreaterThanOrEqual(0)
    expect(opened).toBeLessThan(120)

    // The post card.
    await scroller.evaluate((node) => node.scrollTo(0, 0))
    await expect(view.locator('h1')).toHaveText(HN_TITLE)
    const post = view.locator('[data-thread-post]')
    await expect(post).toContainText('poster · 5 hours ago · 642 points · 30 comments')
    await expect(post.locator('[data-thread-article]')).toContainText('Read the article')
    await expect(post.locator('[data-thread-article]')).toContainText('example.com')
    await shot(orcaPage, 'thread-hn-local-top.png')

    // Authors, depth, the OP mark and real paragraphs, link, quote and code.
    await expect(view.locator('[data-thread-comment]')).toHaveCount(30)
    await expect(comment(view, 1)).toHaveAttribute('data-thread-depth', '0')
    await expect(comment(view, 1).locator('[data-thread-author]')).toHaveText('alice')
    await expect(comment(view, 1).locator('[data-thread-op]')).toHaveCount(0)
    await expect(comment(view, 2)).toHaveAttribute('data-thread-depth', '1')
    await expect(comment(view, 2).locator('[data-thread-op]')).toHaveText('OP')
    const c1 = comment(view, 1).locator('[data-thread-text]')
    await expect(c1.locator('> p').first()).toHaveText('C1. Stay curious.')
    await expect(c1.locator('> p').nth(1)).toHaveText(/^One of the most useful habits/)
    await expect(c1.locator('a[href="https://example.org/habits"]')).toHaveText(
      'reading the source'
    )
    await expect(c1.locator('blockquote')).toHaveText('quiet pages make you read more')
    await expect(c1.locator('pre')).toContainText('const column = 68')
    expect(await comment(view, 5).locator('[data-thread-text] > p').count()).toBe(2)

    // Replies deeper than two levels start folded, with a count.
    await expect(comment(view, 3)).toBeVisible()
    await expect(comment(view, 4)).toBeHidden()
    const bobItem = view.locator('[data-thread-item]', { has: commentInside(orcaPage, 3) }).last()
    await expect(bobItem.locator(':scope > [data-thread-branch] > [data-thread-more]')).toHaveText(
      '4 replies'
    )

    // The plan: summary from comments, the answer lifted, "Top threads", low-value replies folded.
    await expect(view).toHaveAttribute('data-reading-planned', '', { timeout: 30_000 })
    await expect(view).toHaveAttribute('data-reading-shape', 'thread')
    const [prompt = ''] = prompts()
    expect(prompt).toContain('This page is a discussion.')
    expect(prompt).toMatch(/^b\d+ \| comment \| 0 \| alice \| \d+ \| C1\. Stay curious\./m)
    await scroller.evaluate((node) => node.scrollTo(0, 0))
    const bullets = view.locator('[data-reading-summary-item]')
    await expect(bullets).toHaveCount(2)
    await expect(view.locator('[data-reading-ai]')).toHaveText('Summary')
    const lifted = view.locator('[data-thread-lifted]')
    await expect(lifted).toContainText('Best answer')
    await expect(lifted.locator('[data-thread-author]')).toHaveText('hal')
    await expect(view.locator('[data-thread-moved]')).toContainText('hal')
    await expect(view.locator('[data-thread-low] > summary')).toHaveText([
      'ivy · 2 +1 replies',
      'jon · 2 +1 replies'
    ])
    await expect(view.locator('[data-reading-outline="contents"] summary')).toHaveText(
      'Top threads'
    )
    await orcaPage.waitForTimeout(400)
    await shot(orcaPage, 'thread-hn-planned-top.png')
    await bullets.nth(1).click()
    await expect.poll(() => offset(view, 18), { timeout: 5000 }).toBeLessThan(60)
    await scrollSettled(view)
    expect(await offset(view, 18)).toBeGreaterThanOrEqual(0)

    // Folding a branch by its line keeps the comment in place; "N replies" opens it again.
    await scrollViewTo(view, 1, 140)
    const aliceItem = view.locator('[data-thread-tree] > [data-thread-item]').first()
    const line = aliceItem.locator(
      ':scope > [data-thread-branch] > [data-thread-children] > [data-thread-line]'
    )
    const more = aliceItem.locator(':scope > [data-thread-branch] > [data-thread-more]')
    const before = await offset(view, 1)
    await line.click({ position: { x: 5, y: 20 } })
    await expect(comment(view, 2)).toBeHidden()
    await expect(more).toHaveText('7 replies')
    expect(Math.abs((await offset(view, 1)) - before)).toBeLessThanOrEqual(2)
    await shot(orcaPage, 'thread-hn-folded.png')
    await more.click()
    await expect(comment(view, 2)).toBeVisible()
    expect(Math.abs((await offset(view, 1)) - before)).toBeLessThanOrEqual(2)

    // Folding from far down the branch brings its comment to the reading line.
    await scrollViewTo(view, 8, 200)
    expect(await offset(view, 1)).toBeLessThan(0)
    await line.dispatchEvent('click')
    await expect(comment(view, 2)).toBeHidden()
    expect(Math.abs((await offset(view, 1)) - 32)).toBeLessThanOrEqual(2)
    await more.dispatchEvent('click')

    // Opening a folded deep branch keeps its comment still too.
    await scrollViewTo(view, 3, 220)
    const bobBefore = await offset(view, 3)
    await bobItem
      .locator(':scope > [data-thread-branch] > [data-thread-more]')
      .dispatchEvent('click')
    await expect(comment(view, 4)).toBeVisible()
    await expect(comment(view, 5)).toBeHidden()
    expect(Math.abs((await offset(view, 3)) - bobBefore)).toBeLessThanOrEqual(2)
    await orcaPage.waitForTimeout(300)
    await shot(orcaPage, 'thread-hn-deep.png')

    // Leaving maps the comment being read back to its row on the page. (Read the row first: a
    // script in the page takes the focus.)
    const c22Row = await inPage(
      orcaPage,
      '/hn/',
      `Math.round(document.getElementById('1022').getBoundingClientRect().top + scrollY)`
    )
    await scrollViewTo(view, 22, 10)
    await orcaPage.keyboard.press('Escape')
    await expect(view).toHaveCount(0)
    await expect
      .poll(() => inPage(orcaPage, '/hn/', 'Math.round(window.scrollY)'))
      .toBeGreaterThan(c22Row - 4)
    expect(await inPage(orcaPage, '/hn/', 'Math.round(window.scrollY)')).toBeLessThan(c22Row + 4)
    expect(prompts()).toHaveLength(1)
  } finally {
    server.close()
  }
})

test('a Reddit thread reads as a comment tree before any plan', async ({ orcaPage }) => {
  const { server, base } = await serveThreadPages()
  const button = orcaPage.locator('[data-reading-button]:visible')
  const view = orcaPage.locator('[data-reading-view]')
  try {
    await setUp(orcaPage)
    await openPage(
      orcaPage,
      `${base}/reddit/r/reading/comments/abc/how/`,
      `${REDDIT_TITLE} : r/reading`
    )
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await button.click()
    await expect(view).toHaveAttribute('data-reading-shape', 'thread')
    await expect(view.locator('h1')).toHaveText(REDDIT_TITLE)
    const post = view.locator('[data-thread-post]')
    await expect(post).toContainText('op_reader · 321 points · 9 comments')
    await expect(post.locator('[data-thread-post-text] p')).toHaveText([
      'I lose my place in long threads.',
      'What helps you?'
    ])
    // A Reddit self post links to itself: no "Read the article".
    await expect(post.locator('[data-thread-article]')).toHaveCount(0)
    await expect(view.locator('[data-thread-tree] [data-thread-comment]')).toHaveCount(9)
    await expect(comment(view, 1).locator('[data-thread-author]')).toHaveText('ann')
    await expect(comment(view, 1).locator('[data-thread-meta]')).toContainText('39 points')
    await expect(comment(view, 2)).toHaveAttribute('data-thread-depth', '1')
    await expect(comment(view, 2).locator('[data-thread-op]')).toHaveText('OP')
    await expect(comment(view, 9).locator('[data-thread-op]')).toHaveText('OP')
    await expect(comment(view, 1).locator('[data-thread-text] > p')).toHaveCount(2)
    await expect(comment(view, 3)).toHaveAttribute('data-thread-depth', '2')
    await expect(comment(view, 4)).toBeHidden()
    // The agent gives no plan for this page: the local thread stays, quietly.
    await expect(orcaPage.locator('[data-reading-shaping]')).toHaveCount(0, { timeout: 15_000 })
    await expect(view).toHaveAttribute('data-reading-shape', 'thread')
    await expect(view.locator('[data-reading-summary]')).toHaveCount(0)
    await shot(orcaPage, 'thread-reddit.png')
  } finally {
    server.close()
  }
})
