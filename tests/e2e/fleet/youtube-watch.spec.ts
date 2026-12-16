import { createHash } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { youtubeFixture } from './youtube-pages'

// Forca fork only (fleet/plans/youtube.md, step 4): sponsor skip with Undo, the segments timeline,
// Focus, speed per channel, Settings › Video and its AI switch, on pages that copy YouTube's watch page and a fake
// SponsorBlock. No YouTube and no SponsorBlock are used.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const PORT = 41000 + Math.floor(Math.random() * 9000)
const base = `http://127.0.0.1:${PORT}`
const prefix = createHash('sha256').update('fixture0001').digest('hex').slice(0, 4)
const lookups: string[] = []

test.use({ launchEnv: { FORCA_SPONSORBLOCK_URL: base } })

const VIDEOS: Record<string, { title: string; captions: boolean }> = {
  fixture0001: { title: 'Neural Networks Fixture', captions: true },
  nocaption01: { title: 'Silent Fixture', captions: false }
}

function serve(): Promise<Server> {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', base)
    if (url.pathname.startsWith('/api/skipSegments/')) {
      lookups.push(request.url ?? '')
      response.setHeader('content-type', 'application/json')
      if (!url.pathname.endsWith(`/${prefix}`)) {
        response.statusCode = 404
        response.end('Not Found')
        return
      }
      const row = (UUID: string, category: string, segment: number[]) => ({
        UUID,
        category,
        segment,
        actionType: 'skip'
      })
      response.end(
        JSON.stringify([
          { videoID: 'someoneelse', segments: [row('x', 'sponsor', [1, 100])] },
          {
            videoID: 'fixture0001',
            segments: [row('intro-1', 'intro', [0, 5]), row('sponsor-1', 'sponsor', [30, 60])]
          }
        ])
      )
      return
    }
    const id = url.searchParams.get('v') ?? ''
    const video = VIDEOS[id]
    response.setHeader('content-type', 'text/html')
    response.end(video ? youtubeFixture({ id, ...video }) : '<!doctype html><title>Plain</title>')
  })
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve(server)))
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

const lastSeek = (orca: Page, part = 'fixture0001') =>
  inPage(orca, part, 'window.__forcaSeeks.at(-1) ?? null')

test('sponsor skip with Undo, the timeline, Focus, speed per channel and Settings › Video', async ({
  orcaPage
}) => {
  const server = await serve()
  try {
    await waitForSessionReady(orcaPage)
    await openPage(orcaPage, `${base}/watch?v=fixture0001`, 'Neural Networks Fixture')
    await expect(orcaPage.locator('[data-video-button]:visible')).toBeVisible({ timeout: 15_000 })

    // Only the hash prefix leaves the machine.
    await expect.poll(() => lookups.length, { timeout: 15_000 }).toBeGreaterThan(0)
    expect(lookups[0]).toContain(`/api/skipSegments/${prefix}?categories=`)
    expect(lookups.join(' ')).not.toContain('fixture0001')

    // A sponsor is skipped by itself, with a note and Undo; Undo plays it and it stays.
    await inPage(orcaPage, 'fixture0001', 'window.__forcaPlay(35)')
    await expect.poll(() => lastSeek(orcaPage), { timeout: 10_000 }).toBe(60)
    const note = orcaPage.locator('[data-sonner-toast]:not([data-removed="true"])', {
      hasText: 'Skipped: Sponsor · 0:30'
    })
    await expect(note).toBeVisible({ timeout: 5000 })
    await shot(orcaPage, 'watch-skipped.png')
    await note.getByRole('button', { name: 'Undo' }).click()
    await expect.poll(() => lastSeek(orcaPage)).toBe(30)
    await orcaPage.waitForTimeout(800)
    expect(await lastSeek(orcaPage)).toBe(30)

    // An intro is only shown by default, not skipped.
    await inPage(orcaPage, 'fixture0001', 'window.__forcaPlay(2)')
    await orcaPage.waitForTimeout(800)
    expect(await lastSeek(orcaPage)).toBe(30)

    // The panel's timeline shows both; the skipped kind is marked.
    await orcaPage.locator('[data-video-button]:visible').click()
    const panel = orcaPage.locator('[data-video-panel]:visible')
    await expect(panel.locator('[data-video-segment]')).toHaveCount(2)
    await expect(
      panel.locator('[data-video-segment="sponsor"][data-video-segment-skipped]')
    ).toHaveCount(1)
    await expect(
      panel.locator('[data-video-segment="intro"]:not([data-video-segment-skipped])')
    ).toHaveCount(1)

    // Focus hides the up-next list and turns autoplay off; comments stay.
    const shown = (selector: string) =>
      inPage(
        orcaPage,
        'fixture0001',
        `getComputedStyle(document.querySelector(${JSON.stringify(selector)})).display !== 'none'`
      )
    expect(await shown('#related')).toBe(true)
    await panel.locator('[data-video-focus]').click()
    await expect(panel.locator('[data-video-focus]')).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => shown('#related'), { timeout: 5000 }).toBe(false)
    expect(await shown('#comments')).toBe(true)
    await expect
      .poll(() =>
        inPage(
          orcaPage,
          'fixture0001',
          `document.querySelector('.ytp-autonav-toggle-button').getAttribute('aria-checked')`
        )
      )
      .toBe('false')
    await shot(orcaPage, 'watch-focus.png')
    await panel.locator('[data-video-focus]').click()
    await expect.poll(() => shown('#related'), { timeout: 5000 }).toBe(true)

    // Speed per channel: a change is remembered, and the channel's next video plays at it.
    await inPage(
      orcaPage,
      'fixture0001',
      'document.getElementById("movie_player").setPlaybackRate(1.5)'
    )
    await expect
      .poll(() => orcaPage.evaluate(() => window.localStorage.getItem('forca.video.speeds.v1')))
      .toBe(JSON.stringify({ 'Fixture Channel': 1.5 }))
    await openPage(orcaPage, `${base}/watch?v=nocaption01`, 'Silent Fixture')
    await expect
      .poll(
        () =>
          inPage(
            orcaPage,
            'nocaption01',
            'document.getElementById("movie_player").getPlaybackRate()'
          ),
        { timeout: 15_000 }
      )
      .toBe(1.5)

    // Settings › Video: turning comments off reaches the open page.
    await orcaPage.evaluate(() => {
      const state = window.__store?.getState()
      state?.openSettingsTarget({ pane: 'appearance', repoId: null })
      state?.openSettingsPage()
    })
    await orcaPage
      .locator('[data-settings-sidebar]')
      .getByRole('button', { name: 'Video', exact: true })
      .click()
    await expect(orcaPage.getByText('Skip: Sponsor', { exact: true })).toBeVisible()
    await expect(
      orcaPage.getByRole('button', { name: 'Forget 1 channel', exact: true })
    ).toBeVisible()
    await orcaPage.getByRole('switch', { name: 'Hide comments' }).click()
    await orcaPage.getByRole('switch', { name: 'Summary and Find a moment' }).click()
    await shot(orcaPage, 'watch-settings.png')
    await orcaPage.evaluate(() => window.__store?.getState().closeSettingsPage())
    await expect
      .poll(
        () =>
          inPage(
            orcaPage,
            'nocaption01',
            `getComputedStyle(document.querySelector('#comments')).display`
          ),
        { timeout: 5000 }
      )
      .toBe('none')

    // With the AI parts off, the panel makes no summary and search is words only.
    await openPage(orcaPage, `${base}/watch?v=fixture0001&t=1`, 'Neural Networks Fixture')
    await orcaPage.locator('[data-video-button]:visible').click()
    const plain = orcaPage.locator('[data-video-panel]:visible')
    await expect(plain.locator('[data-video-summary-off]')).toBeVisible()
    await expect(plain.locator('[data-video-summary-wait]')).toHaveCount(0)
    await plain.locator('[data-video-tab="transcript"]').click()
    await plain.locator('[data-video-search]').fill('where is the bias')
    await expect(plain.locator('[data-video-search]')).toHaveAttribute(
      'placeholder',
      'Search the transcript'
    )
    await expect(plain.locator('[data-video-find-moment]')).toHaveCount(0)
    await shot(orcaPage, 'watch-ai-off.png')
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
})
