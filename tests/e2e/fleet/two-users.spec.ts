import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  openLocalSiteWithBadge,
  pageCookies,
  pageStorage,
  runInPage,
  setPageCookie,
  type LocalSite
} from './local-site-pages'

// Forca fork only (LOCAL-271): the dev badge opens the local page twice side by side, as User A
// and User B, each in a container of its own; a side can start from a saved app state.

const PORT = 51_895
const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

test('two users open side by side with their own cookies', async ({ orcaPage, electronApp }) => {
  // Why: it starts a real server in a terminal, waits for a port scan, then loads two pages.
  test.setTimeout(150_000)
  let site: LocalSite | null = null
  try {
    site = await openLocalSiteWithBadge(orcaPage, electronApp, PORT, 'two-users-site-271')
    const url = `http://127.0.0.1:${PORT}/`
    await runInPage(electronApp, PORT, "localStorage.setItem('user', 'admin')")
    await setPageCookie(electronApp, url, { name: 'sid', value: 'admin-sid', httpOnly: true })

    const badge = orcaPage.locator('[data-forca-dev-badge]:visible').first()
    await badge.click()
    await orcaPage.locator('[data-forca-app-states]:visible').click()
    await orcaPage.locator('[data-forca-app-state-save]:visible').click()
    const save = orcaPage.locator('[data-forca-save-state-dialog]:visible')
    await save.getByRole('textbox').fill('admin')
    await save.getByRole('button', { name: 'Save' }).click()
    await expect(save).toHaveCount(0)

    await badge.click()
    await orcaPage.locator('[data-forca-two-users]:visible').click()
    const dialog = orcaPage.locator('[data-forca-two-users-dialog]:visible')
    await expect(dialog).toBeVisible()
    await dialog.locator('[data-forca-two-users-side="User A"]').click()
    await orcaPage.getByRole('option', { name: 'admin' }).click()
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'two-users-dialog.png') })
    }
    await dialog.getByRole('button', { name: 'Open side by side' }).click()
    await expect(dialog).toHaveCount(0)

    // Two new tabs, each in its own container, the second in a split to the right.
    await expect
      .poll(() =>
        orcaPage.evaluate(() => {
          const state = window.__store!.getState()
          return (state.groupsByWorktree[state.activeWorktreeId ?? ''] ?? []).length
        })
      )
      .toBe(2)
    const profiles = await orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.browserTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).map(
        (tab) => tab.sessionProfileId ?? null
      )
    })
    expect(profiles).toHaveLength(3)
    expect(new Set(profiles).size).toBe(3)

    // User A starts from the saved state; User B has a jar of its own, empty here.
    await expect
      .poll(() => pageStorage(electronApp, PORT, 1), { timeout: 30_000 })
      .toEqual({ local: [['user', 'admin']], session: [] })
    await expect
      .poll(() => pageCookies(electronApp, url, 1))
      .toEqual([{ name: 'sid', value: 'admin-sid', httpOnly: true }])
    expect(await pageCookies(electronApp, url, 2)).toEqual([])
    expect(await pageStorage(electronApp, PORT, 2)).toEqual({ local: [], session: [] })
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'two-users-split.png') })
    }
  } finally {
    site?.stop()
  }
})
