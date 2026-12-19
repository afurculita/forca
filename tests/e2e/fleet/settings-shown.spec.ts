import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { openSettingsTabAt, settingsTab } from './settings-tab-e2e'

// Forca fork only (FOR-460, fleet/plans/forca-urls.md "Pages as tabs"): the Settings tab counts as
// Settings open. The sidebar's Settings button lights while the tab is on screen, and "pair a phone"
// from the app menu opens the tab at Mobile.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

test('the Settings button lights for the Settings tab, and phone pairing opens it at Mobile', async ({
  orcaPage,
  electronApp
}) => {
  // Builds and starts the app, then opens Settings twice.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  // Forca's sidebar Settings button (the app rail's account button is hidden in this layout).
  const account = orcaPage.getByRole('button', { name: 'Settings', exact: true }).first()
  await expect(account).not.toHaveAttribute('aria-current', 'page')

  await openSettingsTabAt(orcaPage, 'appearance')
  await expect(account).toHaveAttribute('aria-current', 'page')

  // Another tab in front: the button goes dark, though the Settings tab stays open.
  await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    state.setActiveTabType('terminal', state.activeWorktreeId)
  })
  await expect(account).not.toHaveAttribute('aria-current', 'page')

  // The app menu's "pair a phone" goes to the Settings tab, at Mobile.
  // Why the handler swap: main keeps the pending request for the window to read back, and only a
  // paired device's RPC sets it; answering "this computer" stands in for that.
  await electronApp.evaluate(({ BrowserWindow, ipcMain }) => {
    ipcMain.removeHandler('ui:consumePendingOpenMobilePairing')
    ipcMain.handle('ui:consumePendingOpenMobilePairing', () => ({}))
    const win = BrowserWindow.getAllWindows().find((entry) => !entry.isDestroyed())
    win?.webContents.send('ui:openMobilePairing', {})
  })
  await expect(settingsTab(orcaPage)).toBeVisible()
  await expect(account).toHaveAttribute('aria-current', 'page')
  await expect
    .poll(() =>
      orcaPage.evaluate(() => {
        const state = window.__store!.getState()
        return (state.browserTabsByWorktree[state.activeWorktreeId ?? ''] ?? [])
          .map((tab) => tab.url)
          .filter((url) => url.startsWith('forca://settings'))
      })
    )
    .toEqual(['forca://settings/mobile'])
  // The pairing QR code makes itself, with no click on Generate.
  await expect(settingsTab(orcaPage).getByText(/Loading settings/)).toHaveCount(0, {
    timeout: 20_000
  })
  await expect(
    settingsTab(orcaPage).getByRole('img', { name: 'QR Code for mobile pairing' })
  ).toBeVisible({
    timeout: 30_000
  })
  if (SCREENSHOTS) {
    await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'settings-shown-mobile.png') })
  }
})
