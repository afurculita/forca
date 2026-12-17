import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { openPage, setUpShapes, shot } from './reading-shapes-e2e-setup'

// Forca fork only (fleet/plans/reading-mode.md, step 3): select text in the reading view, press
// ✦ Ask, and the page's tab chat opens on it. The question carries the selection and the reading
// view's clean article, not the page's menus. A fake `claude` answers; no model is called.

const stubRoot = mkdtempSync(path.join(tmpdir(), 'forca-reading-ask-'))
const stubLog = path.join(stubRoot, 'claude-reading-ask.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'tab-chat-stub.cjs')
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

const TITLE = 'The Harbor Light'
const PICKED = 'The lighthouse was first lit in the winter of 1874'
const CHROME = 'askchrome-menu-marker'

function articleHtml(): string {
  const parts = Array.from(
    { length: 8 },
    (_, index) =>
      `<p>P${index + 1}. A walk along the harbor gives the mind room to settle, and the boats move at a pace that makes it easy to think one thought at a time. This paragraph is long enough to count as real text for the readable check.</p>`
  )
  parts.splice(
    3,
    0,
    `<p>${PICKED}, after two years of work on the rocks at the mouth of the bay. Its keepers wrote the weather in a book that still exists.</p>`
  )
  return `<!doctype html><html><head><title>${TITLE}</title></head><body>
<nav><a href="/">${CHROME} Home</a> <a href="/">Shop</a> <a href="/">Sign in</a></nav>
<article><h1>${TITLE}</h1>${parts.join('\n')}</article>
</body></html>`
}

function serveArticle(): Promise<{ server: Server; base: string }> {
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html; charset=utf-8')
    response.end(articleHtml())
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

test('✦ Ask on a selection in the reading view asks the tab chat about it', async ({
  orcaPage
}) => {
  test.setTimeout(180_000)
  const { server, base } = await serveArticle()
  const button = orcaPage.locator('[data-reading-button]:visible')
  const view = orcaPage.locator('[data-reading-view]')
  const askButton = orcaPage.locator('[data-reading-ask] button')
  const input = orcaPage.locator('[data-tab-chat-input]:visible')
  try {
    await setUpShapes(orcaPage, wrapperPath)
    await openPage(orcaPage, `${base}/light`, TITLE)
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await button.click()
    await expect(view.locator('h1')).toHaveText(TITLE)
    // The stub's reply is no plan: the local view stays.
    await expect(orcaPage.locator('[data-reading-shaping]')).toHaveCount(0, { timeout: 15_000 })
    await expect(askButton).toHaveCount(0)

    // Selecting a sentence shows ✦ Ask over it.
    await view.evaluate((root, picked) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      let text: Text | null = null
      while (!text && walker.nextNode()) {
        const node = walker.currentNode as Text
        text = node.data.includes(picked) ? node : null
      }
      if (!text) {
        throw new Error('picked text not found')
      }
      const start = text.data.indexOf(picked)
      const range = document.createRange()
      range.setStart(text, start)
      range.setEnd(text, start + picked.length)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
    }, PICKED)
    await expect(askButton).toBeVisible()
    await shot(orcaPage, 'reading-ask-button.png')

    // ✦ Ask opens the page's chat with the selection attached and the cursor in the box.
    await askButton.click()
    await expect(input).toBeFocused()
    await expect(askButton).toHaveCount(0)
    await expect(orcaPage.getByText(/Selection · 1 line/)).toBeVisible()
    await orcaPage.waitForTimeout(400)
    await shot(orcaPage, 'reading-ask-chat.png')

    // The question sends the selection and the clean article, not the page's menu.
    await input.fill('When was it first lit?')
    await input.press('Enter')
    await expect
      .poll(() => prompts().find((prompt) => prompt.includes('When was it first lit?')), {
        timeout: 30_000
      })
      .toBeTruthy()
    const sent = prompts().find((prompt) => prompt.includes('When was it first lit?')) ?? ''
    const tabPart = sent.split('Earlier in this chat:')[0]
    expect(tabPart).toContain(PICKED)
    expect(tabPart).toContain('P8. A walk along the harbor')
    expect(tabPart).not.toContain(CHROME)
    await expect(orcaPage.getByText(/Stub answer/)).toBeVisible({ timeout: 15_000 })

    // A click that selects nothing hides the button again.
    await view.evaluate(() => window.getSelection()?.removeAllRanges())
    await expect(askButton).toHaveCount(0)
  } finally {
    server.close()
  }
})
