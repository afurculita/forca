import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-setup'

// Forca fork only: with the app rail on, Search, the Agent Dashboard and Bots are rail buttons,
// and the spaces sidebar opens on the project's name, status line and Start box, pinned at the top.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const T = { timeout: 15_000 }

test('rail tools: search, dashboard and bots on the rail; the space head stays pinned', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)
  await orcaPage.evaluate(async () => {
    await window.__store!.getState().updateSettings({
      experimentalAppRail: true,
      experimentalAgentDashboardPopout: true
    })
  })

  // The rail has Search and the Agent Dashboard; the sidebar no longer lists them.
  const search = orcaPage.getByTestId('forca-rail-search')
  await expect(search).toBeVisible(T)
  await expect(orcaPage.getByTestId('forca-rail-dashboard')).toBeVisible(T)
  await expect(orcaPage.locator('[data-contextual-tour-target="sidebar-navigation"]')).toBeHidden()
  await expect(orcaPage.locator('[data-sidebar-bots-split]')).toHaveCount(0)

  // Search opens the same palette the sidebar's Search did.
  await search.click()
  await expect
    .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeModal), T)
    .toBe('worktree-palette')
  await orcaPage.keyboard.press('Escape')

  // Bots open as a panel beside the rail when this profile has bots.
  const bots = orcaPage.getByTestId('forca-rail-bots')
  if ((await bots.count()) > 0) {
    await bots.click()
    await expect(orcaPage.getByTestId('forca-rail-bots-panel')).toBeVisible(T)
    await orcaPage.keyboard.press('Escape')
  }

  // The project's name, status line and Start box top the sidebar; the Workspaces header is gone.
  const head = orcaPage.locator('[data-forca-space-head]')
  await expect(head).toBeVisible(T)
  await expect(head.locator('[data-forca-space-status-line]')).toBeVisible()
  await expect(head.getByTestId('sidebar-start-box')).toBeVisible()
  await expect(
    orcaPage.locator('[data-sidebar-content-shell]').getByText('Workspaces', { exact: true })
  ).toHaveCount(0)
  const shell = (await orcaPage.locator('[data-sidebar-content-shell]').boundingBox())!
  const headBox = (await head.boundingBox())!
  expect(headBox.y - shell.y).toBeLessThan(12)

  // The list scrolls under the head, which stays where it is.
  const scroller = orcaPage.locator('[data-forca-space-scroll]')
  await scroller.evaluate((node) => {
    const filler = document.createElement('div')
    filler.style.height = '2000px'
    filler.style.flexShrink = '0'
    filler.dataset.e2eFiller = ''
    node.appendChild(filler)
    node.scrollTop = 600
  })
  await expect.poll(() => scroller.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)
  expect((await head.boundingBox())!.y).toBe(headBox.y)
  await scroller.evaluate((node) => {
    node.querySelector('[data-e2e-filler]')?.remove()
    node.scrollTop = 0
  })

  // The arrow beside the name opens the project menu, which now has New Workspace and Add Project.
  await head.locator('[data-forca-space-head-menu]').click()
  const menu = orcaPage.locator('[data-forca-space-menu]')
  await expect(menu.locator('[data-forca-space-menu-item="new-workspace"]')).toBeVisible(T)
  await expect(menu.locator('[data-forca-space-menu-item="add-project"]')).toBeVisible()
  if (SCREENSHOTS) {
    await orcaPage.screenshot({ path: `${SCREENSHOTS}/rail-tools-menu.png` })
  }
  await orcaPage.keyboard.press('Escape')
  if (SCREENSHOTS) {
    await orcaPage.mouse.move(800, 400)
    await orcaPage.screenshot({ path: `${SCREENSHOTS}/rail-tools.png` })
  }
})
