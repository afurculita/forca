import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { youtubeFixture, type FixtureVideo } from './youtube-pages'

// Forca fork only (fleet/plans/youtube.md, step 6): frame grabs in notes, the ⌥-hover summary card
// (the other video is read in a hidden page) and "Sum up the playlist", on pages that copy
// YouTube's, with a fake `claude`. No model and no YouTube are used.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const PORT = 41000 + Math.floor(Math.random() * 9000)
const base = `http://127.0.0.1:${PORT}`
const stubRoot = mkdtempSync(path.join(tmpdir(), 'forca-video-extras-'))
const stubLog = path.join(stubRoot, 'claude-video.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'video-summary-stub.cjs')
  )} ${JSON.stringify(stubLog)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

// Hidden reads go to the test's pages; no sponsor lookups leave the machine.
test.use({
  launchEnv: { FORCA_YOUTUBE_URL: base, FORCA_SPONSORBLOCK_URL: 'http://127.0.0.1:9' }
})

const PLAYLIST: [string, string][] = [
  ['fixture0001', 'Neural Networks Fixture'],
  ['fixture0002', 'Second Fixture'],
  ['nocaption01', 'Silent Fixture']
]

const VIDEOS: Record<string, FixtureVideo> = {
  fixture0001: {
    id: 'fixture0001',
    title: 'Neural Networks Fixture',
    captions: true,
    related: [['fixture0002', 'Second Fixture']]
  },
  fixture0002: { id: 'fixture0002', title: 'Second Fixture', captions: true },
  nocaption01: { id: 'nocaption01', title: 'Silent Fixture', captions: false }
}

const served: string[] = []

function serve(): Promise<Server> {
  const server = createServer((request, response) => {
    served.push(request.url ?? '')
    const url = new URL(request.url ?? '/', base)
    const video = VIDEOS[url.searchParams.get('v') ?? '']
    const inList = url.searchParams.get('list') === 'PLfix'
    response.setHeader('content-type', 'text/html')
    response.end(
      video
        ? youtubeFixture(
            inList ? { ...video, playlist: { title: 'Fixture course', videos: PLAYLIST } } : video
          )
        : '<!doctype html><title>Plain</title>'
    )
  })
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve(server)))
}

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

const loads = (videoId: string) =>
  served.filter((url) => url.startsWith(`/watch?v=${videoId}`)).length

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

test('frame grabs, the ⌥-hover card and the playlist summary', async ({ orcaPage }) => {
  const server = await serve()
  try {
    await waitForSessionReady(orcaPage)
    await orcaPage.evaluate(async (claude) => {
      await window.__store!.getState().updateSettings({ agentCmdOverrides: { claude } })
    }, wrapperPath)

    // Settings › Video › Extra tools: both are off until turned on.
    await orcaPage.evaluate(() => {
      const state = window.__store?.getState()
      state?.openSettingsTarget({ pane: 'appearance', repoId: null })
      state?.openSettingsPage()
    })
    await orcaPage
      .locator('[data-settings-sidebar]')
      .getByRole('button', { name: 'Video', exact: true })
      .click()
    const hoverSwitch = orcaPage.getByRole('switch', { name: 'Summary card on ⌥-hover' })
    await expect(hoverSwitch).toHaveAttribute('aria-checked', 'false')
    await hoverSwitch.click()
    await orcaPage.getByRole('switch', { name: 'Sum up a playlist' }).click()
    await orcaPage.evaluate(() => window.__store?.getState().closeSettingsPage())

    await openPage(orcaPage, `${base}/watch?v=fixture0001`, 'Neural Networks Fixture')
    await orcaPage.locator('[data-video-button]:visible').click({ timeout: 15_000 })
    const panel = orcaPage.locator('[data-video-panel]:visible')
    await expect(panel.locator('[data-video-summary]')).toBeVisible({ timeout: 20_000 })

    // A note with the frame on screen.
    await panel.locator('[data-video-tab="notes"]').click()
    await panel.locator('[data-video-note-input]').fill('The digit')
    // "With the frame" stays as it was left; Enter saves the note with the picture.
    await panel.locator('[data-video-note-frame]').click()
    await expect(panel.locator('[data-video-note-frame]')).toHaveAttribute('data-state', 'checked')
    await panel.locator('[data-video-note-input]').press('Enter')
    await expect(panel.locator('[data-video-note]')).toContainText('The digit')
    await expect(panel.locator('[data-video-note-image]')).toHaveAttribute(
      'src',
      /^data:image\/jpeg;base64,/
    )
    await shot(orcaPage, 'extras-frame.png')
    await panel.locator('[data-video-tab="summary"]').click()

    // ⌥ over a related video: a card, with that video read in a hidden page and summed up.
    expect(loads('fixture0002')).toBe(0)
    await inPage(orcaPage, 'fixture0001', `document.querySelector('#related').scrollIntoView()`)
    // ast-grep-ignore: test-no-real-time-wait -- the late scroll event clears the hover card, so let it land before hovering
    await orcaPage.waitForTimeout(400)
    await inPage(
      orcaPage,
      'fixture0001',
      `document.querySelector('#related img').dispatchEvent(new MouseEvent('mouseover', { bubbles: true, altKey: true }))`
    )
    const card = orcaPage.locator('[data-video-card]')
    await expect(card).toBeVisible({ timeout: 5000 })
    await expect(card).toHaveAttribute('data-video-card', 'ready', { timeout: 40_000 })
    await expect(card).toContainText('SHORTTEXT')
    expect(loads('fixture0002')).toBe(1)
    expect(
      prompts('You summarize').some((prompt) => prompt.includes('Title: Second Fixture'))
    ).toBe(true)
    await shot(orcaPage, 'extras-card.png')
    // Esc in the page closes it.
    await inPage(
      orcaPage,
      'fixture0001',
      `document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`
    )
    await expect(card).toHaveCount(0)

    // A video from a playlist: sum up the whole list. The second video's summary is already kept.
    await openPage(orcaPage, `${base}/watch?v=fixture0001&list=PLfix`, 'Neural Networks Fixture')
    // The new tab's button: the old tab's (pressed) one can still be on screen for a moment.
    await orcaPage
      .locator('[data-video-button][aria-pressed="false"]:visible')
      .click({ timeout: 15_000 })
    const listPanel = orcaPage.locator('[data-video-panel]:visible')
    const run = listPanel.locator('[data-video-playlist-run]')
    await expect(run).toHaveText(/^Sum up the playlist\s*3 videos$/, { timeout: 20_000 })
    await run.click()
    const section = listPanel.locator('[data-video-playlist="ready"]')
    await expect(section).toContainText('PLAYLIST A fixture course in three videos.', {
      timeout: 60_000
    })
    await expect(section.locator('[data-video-playlist-item]')).toHaveCount(3)
    await expect(section).toContainText('LINE for nocaption01')
    const [asked = ''] = prompts('You sum up a YouTube playlist')
    expect(asked).toContain('Playlist: Fixture course')
    expect(asked).toContain('3. [nocaption01] Silent Fixture - (no summary)')
    expect(asked).toMatch(/2\. \[fixture0002\] Second Fixture - SHORTTEXT/)
    // Kept from the card: the second video was not read again.
    expect(loads('fixture0002')).toBe(1)
    await shot(orcaPage, 'extras-playlist.png')
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
})
