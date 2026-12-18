import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (FOR-429, fleet/plans/forca-urls.md "Pages as tabs"): opening Settings opens
// one tab in the workspace on screen; opening it again goes back to that tab. The tab's address
// follows the section in view, and Settings' back button closes the tab.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

function settingsTabs(orca: Page): Promise<string[]> {
  return orca.evaluate(() => {
    const state = window.__store!.getState()
    return (state.browserTabsByWorktree[state.activeWorktreeId ?? ''] ?? [])
      .map((tab) => tab.url)
      .filter((url) => url.startsWith('forca://settings'))
  })
}

test('Settings opens as one tab whose address follows the section', async ({ orcaPage }) => {
  // Builds and starts the app, then opens Settings three ways.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)

  await orcaPage.evaluate(() => window.__store!.getState().openSettingsPage())
  const page = orcaPage.locator('[data-forca-page-tab="settings"]')
  await expect(page).toBeVisible({ timeout: 20_000 })
  expect(await orcaPage.evaluate(() => window.__store!.getState().activeView)).toBe('terminal')
  await expect.poll(() => settingsTabs(orcaPage)).toEqual(['forca://settings/general'])

  // Opening it again, at a section, goes to the same tab and moves it there.
  await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    state.openSettingsTarget({ pane: 'appearance', repoId: null })
    state.openSettingsPage()
  })
  await expect
    .poll(async () => (await settingsTabs(orcaPage)).join(' '))
    .toMatch(/^forca:\/\/settings\/appearance(#[\w-]+)?$/)
  const addressBar = orcaPage.getByRole('combobox', { name: 'Search or enter URL' }).last()
  await expect(addressBar).toHaveValue(/^forca:\/\/settings\/appearance/)

  // A click in Settings' own list moves the address too.
  await page.getByRole('button', { name: 'Terminal', exact: true }).first().click()
  await expect
    .poll(async () => (await settingsTabs(orcaPage)).join(' '))
    .toMatch(/^forca:\/\/settings\/terminal(#[\w-]+)?$/)
  await expect(addressBar).toHaveValue(/^forca:\/\/settings\/terminal/)
  // The section's own content draws, not just its heading.
  await expect(page.getByText(/Loading settings/)).toHaveCount(0, { timeout: 20_000 })
  await expect(page.getByRole('heading', { name: 'Terminal shell' })).toBeVisible()
  await shot(orcaPage, 'settings-tab.png')

  // The tab is never left loading.
  expect(
    await orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.browserTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).some(
        (tab) => tab.url.startsWith('forca://settings') && tab.loading
      )
    })
  ).toBe(false)

  // Back to app closes the tab.
  await page
    .getByRole('button', { name: /Back to app/ })
    .first()
    .click()
  await expect.poll(() => settingsTabs(orcaPage)).toEqual([])
})
