import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  expect,
  type ElectronApplication,
  type Locator,
  type Page
} from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { openLocalSiteWithBadge, runInPage } from './local-site-pages'

// Forca fork only (fleet/plans/dev-pill.md, steps 1-5): the dev pill is quiet at rest, grows a
// token with ✕ for each change to the tab, folds past three into `+N`, counts the page's errors,
// and still shows the tokens on a page no local server serves. It works from the keyboard and
// shrinks to `● ⚠1 +2` in a narrow address bar.

const PORT = 51_898
const PANEL_PORT = 51_899
const KEYS_PORT = 51_897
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

/** Opens ⌘K's palette with `query` typed in. */
async function openPalette(page: Page, query: string): Promise<void> {
  await page.evaluate(
    (value) => window.__store?.getState().openModal('worktree-palette', { query: value }),
    query
  )
  await expect
    .poll(() => page.evaluate(() => window.__store?.getState().activeModal))
    .toBe('worktree-palette')
}

/** `panel`: the open dev panel under the pill, not just the address bar. */
async function shoot(page: Page, name: string, panel = false): Promise<void> {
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
    const clip = !box
      ? undefined
      : panel
        ? {
            x: Math.max(0, box.x + box.width - 480),
            y: Math.max(0, box.y - 12),
            width: 500,
            height: 620
          }
        : {
            x: Math.max(0, box.x - 300),
            y: Math.max(0, box.y - 12),
            width: box.width + 400,
            height: 120
          }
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

    // ⌘K offers no "Dev: …" command on a page without a web address.
    await openPalette(orcaPage, 'Dev:')
    await expect(orcaPage.getByText('Dev: Open dev panel', { exact: true })).toHaveCount(0)
    await expect(orcaPage.getByText('Dev: Extra headers', { exact: true })).toHaveCount(0)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

test('dev panel: header, quick switches, tiles, search and the errors foot', async ({
  orcaPage,
  electronApp
}) => {
  // Why: it starts a real server in a terminal and waits for the port scan to find it.
  test.setTimeout(150_000)
  const site = await openLocalSiteWithBadge(orcaPage, electronApp, PANEL_PORT, 'dev-panel-site')
  try {
    const pill = orcaPage.locator('[data-forca-dev-pill]:visible')
    await runInPage(electronApp, PANEL_PORT, "console.error('dev panel test')")
    await expect(pill.locator('[data-forca-pill-errors]')).toHaveText('1', { timeout: 15_000 })

    // Step 3: hover slides the pinned tools in at the pill's left edge. Nothing else moves.
    const badge = pill.locator('[data-forca-dev-badge]')
    const address = pill.locator('xpath=ancestor::*[.//input][1]').locator('input').first()
    const row = pill.locator('[data-forca-pill-hover-row]')
    const badgeBefore = await badge.boundingBox()
    const addressBefore = await address.boundingBox()
    await badge.hover()
    await expect.poll(async () => (await row.boundingBox())?.width ?? 0).toBeGreaterThan(60)
    for (const id of ['log', 'sizes', 'phone']) {
      await expect(row.locator(`[data-forca-pill-pin="${id}"]`)).toBeVisible()
    }
    expect((await badge.boundingBox())?.x).toBe(badgeBefore?.x)
    expect((await address.boundingBox())?.x).toBe(addressBefore?.x)
    await shoot(orcaPage, 'hover-row')
    // A pinned tool runs straight from the row: the server log opens, and closes again.
    const logView = (): Promise<unknown> =>
      orcaPage.evaluate(() => {
        const saved: unknown = JSON.parse(localStorage.getItem('forca.serverLog.v1') ?? '{}')
        return typeof saved === 'object' && saved !== null && 'views' in saved
          ? Object.values(Object(saved.views))
          : []
      })
    await row.locator('[data-forca-pill-pin="log"]').click()
    await expect.poll(logView).toContain('open')
    await row.locator('[data-forca-pill-pin="log"]').click()
    await expect.poll(logView).not.toContain('open')

    await badge.click()
    const panel = orcaPage.locator('[data-forca-dev-panel]')
    await expect(panel).toHaveAttribute('role', 'menu')
    const search = panel.locator('[data-forca-dev-search]')
    await expect(search).toBeFocused()
    await expect(panel.getByRole('menuitem', { name: 'Show server log' })).toBeVisible()
    await expect(panel.getByRole('menuitem', { name: 'Stop server' })).toBeVisible()
    await expect(panel.getByRole('menuitem', { name: 'Fix with agent' })).toBeVisible()
    await shoot(orcaPage, 'panel', true)

    // A quick switch changes the tab and the panel stays open.
    const dark = panel.locator('[data-forca-panel-switch="dark"]')
    await dark.click()
    await expect(dark).toHaveAttribute('aria-checked', 'true')
    await expect(pill.locator('[data-forca-tab-emulation]')).toContainText('Dark')

    // The search keeps only the tiles that match.
    await search.fill('lighthouse')
    await expect(panel.locator('[data-forca-lighthouse]')).toBeVisible()
    await expect(panel.getByRole('menuitem', { name: 'Show server log' })).toHaveCount(0)
    await expect(panel.locator('[data-forca-panel-switch]')).toHaveCount(0)
    await search.fill('nothing like this')
    await expect(panel).toContainText('No dev tool matches')

    // Right-click pins and unpins a tile (four at most); pinned tiles carry a dot.
    await search.fill('')
    const tile = (id: string): Locator => panel.locator(`[data-forca-dev-tile="${id}"]`)
    await expect(tile('sizes')).toHaveAttribute('data-pinned', '')
    await tile('requests').locator('[role=menuitem]').click({ button: 'right' })
    await expect(orcaPage.getByText('The pill holds 4 tools')).toBeVisible()
    await expect(tile('requests')).not.toHaveAttribute('data-pinned', '')
    await tile('sizes').locator('[role=menuitem]').click({ button: 'right' })
    await tile('requests').locator('[role=menuitem]').click({ button: 'right' })
    await expect(tile('sizes')).not.toHaveAttribute('data-pinned', '')
    await expect(tile('requests')).toHaveAttribute('data-pinned', '')
    await expect(panel).toBeVisible()
    await shoot(orcaPage, 'pinned', true)
    await orcaPage.keyboard.press('Escape')
    await badge.hover()
    await expect(row.locator('[data-forca-pill-pin="requests"]')).toBeVisible()
    await expect(row.locator('[data-forca-pill-pin="sizes"]')).toHaveCount(0)

    // A tile opens the same dialog the page menu does.
    await badge.click()
    await search.fill('headers')
    await panel.locator('[data-forca-panel-tile="headers"]').click()
    await expect(orcaPage.locator('[data-forca-tab-headers-dialog]:visible')).toBeVisible()
    await orcaPage.keyboard.press('Escape')
    await expect(orcaPage.locator('[data-forca-tab-headers-dialog]:visible')).toHaveCount(0)

    // Step 4: ⌥D opens the panel of the tab on screen, search first.
    await expect(panel).toHaveCount(0)
    await orcaPage.evaluate(() => {
      const focused = document.activeElement
      if (focused instanceof HTMLElement) {
        focused.blur()
      }
    })
    await orcaPage.keyboard.press('Alt+KeyD')
    await expect(panel).toBeVisible()
    await expect(search).toBeFocused()
    await orcaPage.keyboard.press('Escape')
    await expect(panel).toHaveCount(0)

    // ⌘K has every tool as "Dev: …"; running one does what its tile does.
    await openPalette(orcaPage, 'Dev:')
    await expect(orcaPage.getByText('Dev: Lighthouse', { exact: true })).toBeVisible()
    await expect(orcaPage.getByText('Dev: Stop server', { exact: true })).toBeVisible()
    await orcaPage.getByText('Dev: Requests', { exact: true }).click()
    await expect(orcaPage.locator('[data-forca-tab-requests-dialog]:visible')).toBeVisible()
  } finally {
    site.stop()
  }
})

/** Tells the app the page's build state, as main does when the live-reload socket speaks. */
async function sendBuildState(
  electronApp: ElectronApplication,
  browserPageId: string,
  state: 'building' | null
): Promise<void> {
  await electronApp.evaluate(
    ({ BrowserWindow }, event) => {
      for (const window of BrowserWindow.getAllWindows()) {
        window.webContents.send('fleet:buildStatus:changed', event)
      }
    },
    {
      browserPageId,
      status: state ? { tool: 'vite', state, error: null } : null
    }
  )
}

/** Presses Tab until the element `selector` finds has focus; fails after `most` presses. */
async function tabTo(page: Page, selector: string, most: number): Promise<void> {
  const focused = (): Promise<boolean> =>
    page.evaluate((value) => document.activeElement?.matches(value) ?? false, selector)
  for (let presses = 0; presses < most && !(await focused()); presses += 1) {
    await page.keyboard.press('Tab')
  }
  expect(await focused()).toBe(true)
}

test('dev pill: keyboard path, building light and a narrow address bar', async ({
  orcaPage,
  electronApp
}) => {
  // Why: it starts a real server in a terminal and waits for the port scan to find it.
  test.setTimeout(150_000)
  const site = await openLocalSiteWithBadge(orcaPage, electronApp, KEYS_PORT, 'dev-pill-keys-site')
  const window = await electronApp.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0]?.getBounds()
  )
  try {
    const pill = orcaPage.locator('[data-forca-dev-pill]:visible')
    const badge = pill.locator('[data-forca-dev-badge]')
    await expect(badge).toHaveText(`:${KEYS_PORT} python http`)
    await expect(pill).toHaveAttribute('data-forca-pill-room', 'full')
    const pageId = await firstPageId(orcaPage, site.tabId)
    expect(pageId).not.toBe('')

    // The light pulses amber while the server rebuilds.
    await sendBuildState(electronApp, pageId, 'building')
    await expect(badge.locator('[data-forca-build-status]')).toHaveAttribute(
      'data-forca-build-status',
      'building'
    )
    await expect(badge).toHaveText(`:${KEYS_PORT} building…`)
    await shoot(orcaPage, 'building')
    await sendBuildState(electronApp, pageId, null)
    await expect(badge).toHaveText(`:${KEYS_PORT} python http`)

    // Tab reaches the pill; Enter opens the panel, search first.
    await orcaPage.locator('[data-orca-browser-address-bar]:visible').focus()
    await tabTo(orcaPage, '[data-forca-dev-badge]', 4)
    await expect(badge).toBeFocused()
    await orcaPage.keyboard.press('Enter')
    const panel = orcaPage.locator('[data-forca-dev-panel]')
    await expect(panel).toBeVisible()
    await expect(panel.locator('[data-forca-dev-search]')).toBeFocused()
    // ↓ leaves the search for the menu; in the tile grids the arrows go by row and column.
    await orcaPage.keyboard.press('ArrowDown')
    await expect(panel.locator('[role^="menuitem"]:focus')).toHaveCount(1)
    const tile = (id: string): Locator =>
      panel.locator(`[data-forca-dev-tile="${id}"] > [role^="menuitem"]`)
    await tile('log').focus()
    await orcaPage.keyboard.press('ArrowRight')
    await expect(tile('sizes')).toBeFocused()
    await orcaPage.keyboard.press('ArrowDown')
    await expect(tile('api')).toBeFocused()
    await orcaPage.keyboard.press('ArrowUp')
    await expect(tile('sizes')).toBeFocused()
    // Esc closes the panel and gives focus back to the pill.
    await orcaPage.keyboard.press('Escape')
    await expect(panel).toHaveCount(0)
    await expect(badge).toBeFocused()
    await orcaPage.keyboard.press('Space')
    await expect(panel).toBeVisible()
    await orcaPage.keyboard.press('Escape')
    await expect(badge).toBeFocused()

    // A token's ✕ is a stop on the Tab path, with a name, and Enter undoes the change.
    await setNetwork(orcaPage, pageId, { speed: 'slow-3g' })
    const undo = pill.locator('[data-forca-pill-undo="speed"]')
    await expect(undo).toHaveAttribute('aria-label', /\S/)
    await tabTo(orcaPage, '[data-forca-pill-undo="speed"]', 8)
    await orcaPage.keyboard.press('Enter')
    await expect(pill.locator('[data-forca-tab-speed]')).toHaveCount(0)

    // A narrow address bar (a narrow window or split pane): tokens fold, then only `● ⚠1 +2`.
    await setNetwork(orcaPage, pageId, { speed: 'slow-3g', disableCache: true })
    await runInPage(electronApp, KEYS_PORT, "console.error('narrow pill test')")
    await expect(pill.locator('[data-forca-pill-errors]')).toHaveText('1', { timeout: 15_000 })
    const field = pill.locator('xpath=ancestor::form[1]')
    const fieldWidth = (await field.boundingBox())?.width ?? 0
    const pillHeight = (await pill.boundingBox())?.height
    await electronApp.evaluate(
      ({ BrowserWindow }, shrinkBy) => {
        const win = BrowserWindow.getAllWindows()[0]
        const bounds = win?.getBounds()
        if (win && bounds) {
          win.setBounds({ ...bounds, width: bounds.width - shrinkBy })
        }
      },
      Math.max(0, fieldWidth - 340)
    )
    await expect(pill).toHaveAttribute('data-forca-pill-room', 'narrow')
    await expect(badge).toHaveText('')
    await expect(badge).toHaveAttribute('aria-label', new RegExp(`port ${KEYS_PORT}`))
    await expect(pill.locator('[data-forca-pill-token]')).toHaveCount(0)
    await expect(pill.locator('[data-forca-pill-more]')).toHaveText('+2')
    await expect(pill.locator('[data-forca-pill-errors]')).toHaveText('1')
    await expect(pill.locator('[data-forca-pill-hover-row]')).toHaveCount(0)
    expect((await pill.boundingBox())?.height).toBe(pillHeight)
    await shoot(orcaPage, 'narrow')
  } finally {
    if (window) {
      await electronApp.evaluate(({ BrowserWindow }, bounds) => {
        BrowserWindow.getAllWindows()[0]?.setBounds(bounds)
      }, window)
    }
    site.stop()
  }
})
