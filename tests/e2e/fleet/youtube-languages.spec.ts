import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { FIXTURE_LINES, youtubeFixture } from './youtube-pages'

// Forca fork only (fleet/plans/youtube.md, step 5): translated transcript lines and "What viewers
// say", on a page that copies YouTube's watch page, with a fake `claude`. No model, no YouTube.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const stubRoot = mkdtempSync(path.join(tmpdir(), 'forca-video-languages-'))
const stubLog = path.join(stubRoot, 'claude-video.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'video-summary-stub.cjs')
  )} ${JSON.stringify(stubLog)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

// No sponsor lookups leave the machine here.
test.use({ launchEnv: { FORCA_SPONSORBLOCK_URL: 'http://127.0.0.1:9' } })

function prompts(starting: string): string[] {
  if (!existsSync(stubLog)) {
    return []
  }
  return readFileSync(stubLog, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => (JSON.parse(line) as { prompt: string }).prompt)
    .filter((prompt) => prompt.startsWith(starting))
}

function servePages(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const id = new URL(request.url ?? '/', 'http://x').searchParams.get('v') ?? ''
    response.setHeader('content-type', 'text/html')
    response.end(
      id === 'fixture0001'
        ? youtubeFixture({ id, title: 'Neural Networks Fixture', captions: true })
        : '<!doctype html><title>Plain</title>'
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
              .some((candidate) => candidate.title.startsWith(wanted) && !candidate.loading),
          title
        ),
      { timeout: 20_000, message: `${title} did not load` }
    )
    .toBe(true)
}

/** Runs `script` in the page whose address holds `part`. */
function inPage(orca: Page, part: string, script: string): Promise<unknown> {
  return orca.evaluate(
    async ({ part: wanted, script: code }): Promise<unknown> => {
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
      return webview.executeJavaScript(code, true)
    },
    { part, script }
  )
}

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

test('the video panel translates transcript lines and sums up what viewers say', async ({
  orcaPage
}) => {
  const { server, base } = await servePages()
  try {
    await waitForSessionReady(orcaPage)
    await orcaPage.evaluate(async (claude) => {
      await window.__store!.getState().updateSettings({ agentCmdOverrides: { claude } })
    }, wrapperPath)
    await openPage(orcaPage, `${base}/watch?v=fixture0001`, 'Neural Networks Fixture')
    await orcaPage.locator('[data-video-button]:visible').click({ timeout: 15_000 })
    const panel = orcaPage.locator('[data-video-panel]:visible')
    await expect(panel.locator('[data-video-summary]')).toBeVisible({ timeout: 20_000 })

    // No comments are loaded yet, so "What viewers say" waits for a click; nothing was sent.
    await expect(panel.locator('[data-video-viewers="idle"]')).toBeVisible()
    expect(prompts('You sum up')).toHaveLength(0)
    await panel.locator('[data-video-viewers-load]').click()
    await expect(panel.locator('[data-video-viewers="ready"]')).toContainText(
      'VIEWERS Most viewers liked the drawings.',
      { timeout: 20_000 }
    )
    await expect(panel.locator('[data-video-viewers="ready"]')).toContainText('From 6 comments')
    const [asked = ''] = prompts('You sum up')
    expect(asked).toContain('(1200 likes) Loved the drawings')
    expect(asked).toContain('(3 likes) Great pacing')
    // The page scrolled to the comments to load them, then back.
    expect(await inPage(orcaPage, 'fixture0001', 'window.__forcaCommentLoads')).toBe(1)
    await expect.poll(() => inPage(orcaPage, 'fixture0001', 'window.scrollY')).toBe(0)
    // A time in a point is a chip that jumps the video.
    await panel.locator('[data-video-viewer-point] [data-video-time="78"]').click()
    await expect.poll(() => inPage(orcaPage, 'fixture0001', 'window.__forcaSeeks.at(-1)')).toBe(78)
    await shot(orcaPage, 'video-viewers.png')

    // Translate: a Romanian line under each transcript line, marked AI.
    await panel.locator('[data-video-language]').click()
    await orcaPage.locator('[data-video-language-option="ro"]').click()
    await expect(panel.locator('[data-video-language="ro"]')).toHaveAttribute(
      'aria-label',
      'Translate: Română'
    )
    await panel.locator('[data-video-tab="transcript"]').click()
    const translations = panel.locator('[data-video-translation]')
    await expect(translations).toHaveCount(FIXTURE_LINES.length, { timeout: 20_000 })
    await expect(translations.first()).toHaveText(`RO ${FIXTURE_LINES[0][1]}`)
    await expect(panel.locator('[data-video-translation-note]')).toHaveText(
      'Translated into Română · AI'
    )
    const [translate = ''] = prompts('You translate lines')
    expect(translate).toContain('into Romanian.')
    expect(translate).toContain(`lines has exactly ${FIXTURE_LINES.length} strings`)
    expect(prompts('You translate lines')).toHaveLength(1)
    await shot(orcaPage, 'video-translated.png')

    // Off again: the lines go away.
    await panel.locator('[data-video-language]').click()
    await orcaPage.locator('[data-video-language-off]').click()
    await expect(translations).toHaveCount(0)
    await expect(panel.locator('[data-video-language=""]')).toHaveAttribute(
      'aria-label',
      'Translate'
    )
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
})
