import { readdirSync, statSync } from 'node:fs'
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
} from './local-site-helpers'

// Forca fork only (LOCAL-270): the dev badge saves a local page's cookies and storage under a
// name, and restoring it clears the page's state, writes the saved one back and reloads.

const PORT = 51_894
const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

test('a saved app state comes back after the page changes', async ({ orcaPage, electronApp }) => {
  // Why: it starts a real server in a terminal and waits for a port scan before the badge shows.
  test.setTimeout(150_000)
  let site: LocalSite | null = null
  try {
    site = await openLocalSiteWithBadge(orcaPage, electronApp, PORT, 'app-states-site-270')
    const url = `http://127.0.0.1:${PORT}/`
    await runInPage(electronApp, PORT, "localStorage.setItem('user', 'admin')")
    await runInPage(electronApp, PORT, "sessionStorage.setItem('tab', 'a')")
    await setPageCookie(electronApp, url, { name: 'sid', value: 'admin-sid', httpOnly: true })

    const badge = orcaPage.locator('[data-forca-dev-badge]:visible')
    const openStates = async (): Promise<void> => {
      await badge.click()
      await orcaPage.locator('[data-forca-app-states]:visible').click()
    }
    await openStates()
    await orcaPage.locator('[data-forca-app-state-save]:visible').click()
    const dialog = orcaPage.locator('[data-forca-save-state-dialog]:visible')
    await expect(dialog).toContainText('never sends them anywhere')
    await dialog.getByRole('textbox').fill('admin logged in')
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'app-states-save.png') })
    }
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(dialog).toHaveCount(0)

    // The snapshot sits in Forca's own folder, readable by this user only.
    const userData = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const folder = path.join(userData, 'forca-app-states')
    expect(statSync(folder).mode & 0o777).toBe(0o700)
    const files = readdirSync(folder)
    expect(files.length).toBe(2)
    for (const file of files) {
      expect(statSync(path.join(folder, file)).mode & 0o777).toBe(0o600)
    }

    // The app moves on: another user, an extra cookie, other storage.
    await runInPage(electronApp, PORT, "localStorage.setItem('user', 'guest')")
    await runInPage(electronApp, PORT, "localStorage.setItem('cart', '[1]')")
    await setPageCookie(electronApp, url, { name: 'sid', value: 'guest-sid', httpOnly: true })
    await setPageCookie(electronApp, url, { name: 'extra', value: '1', httpOnly: false })

    await openStates()
    const row = orcaPage.locator('[data-forca-app-state="admin logged in"]:visible')
    await expect(row).toContainText('1 cookies')
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'app-states-menu.png') })
    }
    await row.click()
    await expect
      .poll(() => pageStorage(electronApp, PORT), { timeout: 15_000 })
      .toEqual({ local: [['user', 'admin']], session: [['tab', 'a']] })
    await expect
      .poll(() => pageCookies(electronApp, url))
      .toEqual([{ name: 'sid', value: 'admin-sid', httpOnly: true }])

    // Deleting it removes it from the list and its file.
    await openStates()
    await orcaPage.locator('[data-forca-app-state-delete="admin logged in"]:visible').click()
    await expect(row).toHaveCount(0)
    await expect(orcaPage.getByText('No saved states for this address')).toBeVisible()
    expect(readdirSync(folder)).toEqual(['index.json'])
  } finally {
    site?.stop()
  }
})
