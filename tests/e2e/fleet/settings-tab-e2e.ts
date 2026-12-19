import { expect, type Locator, type Page } from '@stablyai/playwright-test'

// Forca fork only (FOR-429): Settings opens as a tab in the workspace on screen, not full window.
// The store's closeSettingsPage only leaves the full-window page, so these helpers close the tab
// with Settings' own close button, and reach a page through the narrow tab's "Browse settings".

type SettingsPane = 'appearance' | 'browser' | 'chat'

export function settingsTab(page: Page): Locator {
  return page.locator('[data-forca-page-tab="settings"]')
}

/** Opens Settings at a page, as a tab, and waits until it shows. */
export async function openSettingsTabAt(page: Page, pane: SettingsPane): Promise<void> {
  await page.evaluate((target) => {
    const state = window.__store!.getState()
    state.openSettingsTarget({ pane: target, repoId: null })
    state.openSettingsPage()
  }, pane)
  await expect(settingsTab(page)).toBeVisible({ timeout: 20_000 })
}

/** Closes the Settings tab with its close button, back to the tab that was open before. */
export async function closeSettingsTab(page: Page): Promise<void> {
  await settingsTab(page).getByRole('button', { name: 'Close settings', exact: true }).click()
  await expect(settingsTab(page)).toHaveCount(0)
}

/** Clicks a page in Settings' list; in a narrow tab the list sits behind "Browse settings". */
export async function goToSettingsPage(page: Page, name: string): Promise<void> {
  const browse = settingsTab(page).getByRole('button', { name: 'Browse settings', exact: true })
  if (await browse.isVisible()) {
    await browse.click()
  }
  const sidebar = page.locator('[data-settings-sidebar]')
  await expect(sidebar).toBeVisible()
  await sidebar.getByRole('button', { name, exact: true }).click()
}
