import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { openLocalSiteWithBadge, runInPage } from './local-site-pages'

// Forca fork only (fleet/plans/dev-pill.md, step 1): the dev pill is quiet at rest, grows a
// token with ✕ for each change to the tab, folds past three into `+N`, counts the page's errors,
// and still shows the tokens on a page no local server serves.

const PORT = 51_898
const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const THEMES: readonly ('light' | 'dark')[] = ['light', 'dark']

type NetworkChange = Parameters<
  NonNullable<Window['api']['fleet']>['devServer']['tabNetwork']['set']
>[1]

function firstPageId(page: Page, tabId: string): Promise<string> {
  return page.evaluate(
    (id) => window.__store?.getState().browserPagesByWorkspace[id]?.[0]?.id ?? '',
    tabId
  )
}

async function setNetwork(page: Page, pageId: string, change: NetworkChange): Promise<void> {
  const ok = await page.evaluate(
    async ({ id, next }) => (await window.api.fleet?.devServer.tabNetwork.set(id, next))?.ok,
    { id: pageId, next: change }
  )
  expect(ok).toBe(true)
}

async function shoot(page: Page, name: string): Promise<void> {
  if (!SCREENSHOTS) {
    return
  }
  for (const theme of THEMES) {
    await page.evaluate(
      (value) => window.__store?.getState().updateSettings({ theme: value }),
      theme
    )
    await expect
      .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(theme === 'dark')
    // The address bar around the pill, and the menu under it when one is open.
    const box = await page.locator('[data-forca-dev-pill]:visible').boundingBox()
    const clip = box
      ? {
          x: Math.max(0, box.x - 300),
          y: Math.max(0, box.y - 12),
          width: box.width + 400,
          height: 120
        }
      : undefined
    await page.screenshot({ path: `${SCREENSHOTS}/dev-pill-${name}-${theme}.png`, clip })
  }
}

test('dev pill: quiet at rest, tokens with undo, folding, errors', async ({
  orcaPage,
  electronApp
}) => {
  // Why: it starts a real server in a terminal and waits for the port scan to find it.
  test.setTimeout(150_000)
  const site = await openLocalSiteWithBadge(orcaPage, electronApp, PORT, 'dev-pill-site')
  try {
    const pill = orcaPage.locator('[data-forca-dev-pill]:visible')
    const badge = pill.locator('[data-forca-dev-badge]')
    await expect(badge).toHaveText(`:${PORT} python http`)
    await expect(pill.locator('[data-forca-pill-token]')).toHaveCount(0)
    await shoot(orcaPage, 'rest')

    const pageId = await firstPageId(orcaPage, site.tabId)
    expect(pageId).not.toBe('')
    const before = await badge.boundingBox()
    await setNetwork(orcaPage, pageId, { speed: 'slow-3g' })
    await expect(pill.locator('[data-forca-tab-speed]')).toHaveText('Slow 3G')
    // No jump: the server part keeps its size, and the pill stays one line high.
    const after = await badge.boundingBox()
    expect(after?.width).toBe(before?.width)
    expect(after?.height).toBe(before?.height)

    // A console error shows as a count; a click opens the server's menu.
    await runInPage(electronApp, PORT, "console.error('dev pill test')")
    const errors = pill.locator('[data-forca-pill-errors]')
    await expect(errors).toHaveText('1', { timeout: 15_000 })
    await shoot(orcaPage, 'something-off')
    await errors.click()
    await expect(orcaPage.getByRole('menu')).toBeVisible()
    await orcaPage.keyboard.press('Escape')

    // Four changes: three show, the fourth folds into +1, and its ✕ is in that menu.
    await setNetwork(orcaPage, pageId, {
      disableCache: true,
      apiRoutes: [{ from: 'https://api.example.com', to: 'http://127.0.0.1:9' }],
      emulation: { colorScheme: 'dark', reducedMotion: false, forcedColors: false, locale: null }
    })
    await expect(pill.locator('[data-forca-pill-token]')).toHaveCount(3)
    const more = pill.locator('[data-forca-pill-more]')
    await expect(more).toHaveText('+1')
    await shoot(orcaPage, 'folded')
    await more.click()
    await orcaPage.getByRole('menu').locator('[data-forca-tab-emulation]').hover()
    await orcaPage.locator('[data-forca-pill-undo="toggles"]:visible').click()
    await expect(more).toHaveCount(0)
    await expect(pill.locator('[data-forca-pill-token]')).toHaveCount(3)

    // ✕ on a token undoes just that change.
    await pill.locator('[data-forca-pill-undo="routes"]').click()
    await expect(pill.locator('[data-forca-tab-routes]')).toHaveCount(0)
    await expect(pill.locator('[data-forca-pill-token]')).toHaveCount(2)
  } finally {
    site.stop()
  }
})

test('dev pill: a page no local server serves shows only its tokens', async ({ orcaPage }) => {
  const folder = mkdtempSync(path.join(tmpdir(), 'forca-dev-pill-'))
  try {
    const file = path.join(folder, 'page.html')
    writeFileSync(file, '<!doctype html><title>Plain page</title><p>plain</p>')
    const tabId = await orcaPage.evaluate((url) => {
      const state = window.__store?.getState()
      return (
        state?.createBrowserTab(state.activeWorktreeId ?? '', url, {
          browserRuntimeEnvironmentId: null
        })?.id ?? ''
      )
    }, pathToFileURL(file).href)
    expect(tabId).not.toBe('')
    await expect.poll(() => firstPageId(orcaPage, tabId)).not.toBe('')
    const pageId = await firstPageId(orcaPage, tabId)
    await expect(orcaPage.locator('[data-forca-dev-pill]:visible')).toHaveCount(0)

    await expect
      .poll(async () =>
        orcaPage.evaluate(
          async (id) =>
            (await window.api.fleet?.devServer.tabNetwork.set(id, { speed: 'offline' }))?.ok,
          pageId
        )
      )
      .toBe(true)
    const pill = orcaPage.locator('[data-forca-dev-pill]:visible')
    await expect(pill.locator('[data-forca-tab-speed="offline"]')).toBeVisible()
    await expect(pill.locator('[data-forca-dev-badge]')).toHaveCount(0)
    await pill.locator('[data-forca-pill-undo="speed"]').click()
    await expect(pill).toHaveCount(0)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
