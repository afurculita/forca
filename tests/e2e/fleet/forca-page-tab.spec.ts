import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (FOR-428, fleet/plans/forca-urls.md "Pages as tabs"): a browser tab whose
// address is forca://settings shows the Settings page over its blank webview. It keeps its
// address and its title, and it fits a pane split next to a terminal.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

test('a forca://settings browser tab shows Settings in a split pane', async ({ orcaPage }) => {
  // Builds and starts the app, then loads Settings in a split pane.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)

  const pageId = await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    const worktreeId = state.activeWorktreeId ?? ''
    const groupId = state.activeGroupIdByWorktree[worktreeId] ?? ''
    const right = state.createEmptySplitGroup(worktreeId, groupId, 'right')
    const tab = state.createBrowserTab(worktreeId, 'forca://settings/appearance', {
      activate: true,
      targetGroupId: right ?? undefined
    })
    return tab.id
  })

  const page = orcaPage.locator('[data-forca-page-tab="settings"]')
  await expect(page).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('Appearance').first()).toBeVisible()

  // The blank webview under the page never replaces the address or the title.
  await expect
    .poll(() =>
      orcaPage.evaluate((id) => {
        const pages = Object.values(window.__store!.getState().browserPagesByWorkspace).flat()
        const found = pages.find((entry) => entry.workspaceId === id)
        return found ? `${found.url} | ${found.title}` : ''
      }, pageId)
    )
    .toBe('forca://settings/appearance | Settings')

  // The address bar shows the page's own address.
  await expect(orcaPage.getByRole('combobox', { name: 'Search or enter URL' }).last()).toHaveValue(
    'forca://settings/appearance'
  )

  // It fits the pane: narrower than the full window, and the window does not switch to Settings.
  const width = await page.evaluate((element) => element.getBoundingClientRect().width)
  const windowWidth = await orcaPage.evaluate(() => window.innerWidth)
  expect(width).toBeLessThan(windowWidth * 0.75)
  expect(await orcaPage.evaluate(() => window.__store!.getState().activeView)).not.toBe('settings')
  await shot(orcaPage, 'forca-page-tab-split.png')
})
