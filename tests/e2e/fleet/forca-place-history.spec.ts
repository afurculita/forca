import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { openSettingsTabAt, settingsTab } from './settings-tab-e2e'

// Forca fork only (FOR-432, fleet/plans/forca-urls.md step 11): titlebar back and forward go
// through the places looked at, by address: a terminal, a Settings tab, the Tasks tab, a web page.
// A place closed since opens again from its address.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

/** The focused pane's tab: its kind and, for a web page tab, its address. */
function shown(orca: Page): Promise<string> {
  return orca.evaluate(() => {
    const state = window.__store!.getState()
    const worktreeId = state.activeWorktreeId ?? ''
    const groupId = state.activeGroupIdByWorktree[worktreeId]
    const tabId = state.groupsByWorktree[worktreeId]?.find((g) => g.id === groupId)?.activeTabId
    const tab = state.unifiedTabsByWorktree[worktreeId]?.find((entry) => entry.id === tabId)
    if (!tab) {
      return 'none'
    }
    if (tab.contentType !== 'browser') {
      return tab.contentType
    }
    const url = state.browserTabsByWorktree[worktreeId]?.find((b) => b.id === tab.entityId)?.url
    return url ?? 'browser'
  })
}

test('back and forward cross terminals, page tabs and web pages by address', async ({
  orcaPage
}) => {
  // Builds and starts the app, opens three places, then steps back and forward through them.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  await expect.poll(() => shown(orcaPage), { timeout: 20_000 }).toBe('terminal')

  const back = orcaPage.getByRole('button', { name: 'Go back', exact: true })
  const forward = orcaPage.getByRole('button', { name: 'Go forward', exact: true })

  await openSettingsTabAt(orcaPage, 'appearance')
  await expect.poll(() => shown(orcaPage)).toBe('forca://settings/appearance')
  await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    state.createBrowserTab(state.activeWorktreeId!, 'about:blank', { activate: true })
  })
  await expect.poll(() => shown(orcaPage), { timeout: 20_000 }).toBe('forca://newtab')

  // Back: Settings, then the terminal. Forward: Settings again.
  await expect(back).toBeEnabled()
  await back.click()
  await expect.poll(() => shown(orcaPage)).toBe('forca://settings/appearance')
  await expect(settingsTab(orcaPage)).toBeVisible()
  await shot(orcaPage, 'back-to-settings.png')
  await back.click()
  await expect.poll(() => shown(orcaPage)).toBe('terminal')
  await forward.click()
  await expect.poll(() => shown(orcaPage)).toBe('forca://settings/appearance')

  // Settings closes; back from the new tab opens it again from its address.
  await forward.click()
  await expect.poll(() => shown(orcaPage)).toBe('forca://newtab')
  await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    const worktreeId = state.activeWorktreeId ?? ''
    const settings = state.unifiedTabsByWorktree[worktreeId]?.find((tab) =>
      state.browserTabsByWorktree[worktreeId]?.some(
        (b) => b.id === tab.entityId && b.url.startsWith('forca://settings')
      )
    )
    state.closeUnifiedTab(settings!.id)
  })
  await expect(settingsTab(orcaPage)).toHaveCount(0)
  await back.click()
  await expect(settingsTab(orcaPage)).toBeVisible({ timeout: 20_000 })
  await expect.poll(() => shown(orcaPage)).toBe('forca://settings/appearance')
  await shot(orcaPage, 'settings-reopened.png')

  // And back once more still reaches the terminal.
  await back.click()
  await expect.poll(() => shown(orcaPage)).toBe('terminal')
})
