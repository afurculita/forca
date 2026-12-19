import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { goToSettingsPage } from './settings-tab-e2e'

// Forca fork only (FOR-431, fleet/plans/forca-urls.md step 10): a new tab's address is
// forca://newtab; the sidebar's page buttons open their pages as tabs and light while the tab is
// in front; the "Open Forca pages full screen" setting keeps pages full window.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

function tabUrls(orca: Page): Promise<string[]> {
  return orca.evaluate(() => {
    const state = window.__store!.getState()
    return (state.browserTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).map((tab) => tab.url)
  })
}

function activeView(orca: Page): Promise<string> {
  return orca.evaluate(() => window.__store!.getState().activeView)
}

test('new tabs are forca://newtab and page buttons open pages as tabs', async ({ orcaPage }) => {
  // Builds and starts the app, then opens a new tab and two pages, then flips the setting.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)

  // A new tab keeps forca://newtab after its blank webview loads; the address bar stays empty.
  await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    state.createBrowserTab(state.activeWorktreeId!, 'about:blank', { activate: true })
  })
  await expect.poll(() => tabUrls(orcaPage)).toEqual(['forca://newtab'])
  const addressBar = orcaPage.getByRole('combobox', { name: 'Search or enter URL' }).last()
  await expect(addressBar).toBeVisible({ timeout: 20_000 })
  await expect(addressBar).toHaveValue('')
  // The blank webview finishes loading (it reports its data: address) and the address stays.
  await expect
    .poll(() =>
      orcaPage.evaluate(() => {
        const state = window.__store!.getState()
        const tab = (state.browserTabsByWorktree[state.activeWorktreeId ?? ''] ?? [])[0]
        return tab ? `${tab.url} ${tab.loading ? 'loading' : 'loaded'}` : null
      })
    )
    .toBe('forca://newtab loaded')
  await expect(orcaPage.locator('webview').first()).toBeAttached()
  expect(await tabUrls(orcaPage)).toEqual(['forca://newtab'])

  // The sidebar's Tasks button opens Tasks as a tab and lights while it is in front.
  const tasksButton = orcaPage.locator('[data-contextual-tour-target="sidebar-tasks"]')
  await tasksButton.click()
  await expect(orcaPage.locator('[data-forca-page-tab="tasks"]')).toBeVisible({ timeout: 20_000 })
  expect(await activeView(orcaPage)).toBe('terminal')
  await expect(tasksButton).toHaveAttribute('aria-current', 'page')
  await shot(orcaPage, 'tasks-from-sidebar.png')

  // Automations too; Tasks goes dark behind it.
  const automationsButton = orcaPage
    .getByRole('button', { name: 'Automations', exact: true })
    .first()
  await automationsButton.click()
  await expect(orcaPage.locator('[data-forca-page-tab="automations"]')).toBeVisible({
    timeout: 20_000
  })
  await expect(automationsButton).toHaveAttribute('aria-current', 'page')
  await expect(tasksButton).not.toHaveAttribute('aria-current', 'page')

  // Tasks again goes back to its open tab, not a second one.
  await tasksButton.click()
  await expect(tasksButton).toHaveAttribute('aria-current', 'page')
  expect(await tabUrls(orcaPage)).toEqual([
    'forca://newtab',
    'forca://tasks',
    'forca://automations'
  ])

  // With "Open Forca pages full screen" on, pages fill the window as before.
  await orcaPage.evaluate(() =>
    window.__store!.getState().updateSettings({ openPagesFullScreen: true })
  )
  await automationsButton.click()
  await expect.poll(() => activeView(orcaPage)).toBe('automations')
  await orcaPage.evaluate(() => window.__store!.getState().openSettingsPage())
  await expect.poll(() => activeView(orcaPage)).toBe('settings')
  expect(await tabUrls(orcaPage)).toEqual([
    'forca://newtab',
    'forca://tasks',
    'forca://automations'
  ])
  await shot(orcaPage, 'settings-full-screen.png')

  // The switch lives in Settings › Spaces and turns tabs back on.
  await goToSettingsPage(orcaPage, 'Spaces')
  const fullScreen = orcaPage.locator('#workspaces-pages-full-screen').getByRole('switch')
  await expect(fullScreen).toBeVisible({ timeout: 20_000 })
  await expect(fullScreen).toBeChecked()
  await fullScreen.click()
  await expect
    .poll(() =>
      orcaPage.evaluate(() => window.__store!.getState().settings?.openPagesFullScreen ?? false)
    )
    .toBe(false)
})
