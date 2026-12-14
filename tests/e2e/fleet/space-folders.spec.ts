import { existsSync } from 'node:fs'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import {
  activeRepo,
  closeToasts,
  reportAgent,
  shownSpace,
  turnSpacesOn
} from './spaces-e2e-helpers'

// Forca fork only (fleet/plans/space-folders.md): a project becomes a space with its own folder
// under ~/Forca/Spaces the first time it needs one, its browser tabs list under Tabs, and inside a
// repo workspace of the space they open in a side pane that closes and comes back.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

type SavedRecords = { records?: Record<string, { homeRepoId?: string; members?: string[] }> }

test('a space folder: the first space tab makes it, and the tab opens in a side pane', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const first = await activeRepo(orcaPage)
  await reportAgent(orcaPage, 'working', 'Fix checkout tax rounding')
  await turnSpacesOn(orcaPage)
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)
  const repoWorkspace = await orcaPage.evaluate(
    () => window.__store?.getState().activeWorktreeId ?? ''
  )
  const overview = orcaPage.locator(`[data-forca-space-overview="${first}"]`)
  const tabs = overview.locator(`[data-forca-space-tabs="${first}"]`)
  await expect(tabs).toContainText('No tabs yet.')
  // A project with no folder yet: Folders lists the project and no space folder.
  await expect(overview.locator('[data-forca-space-home]')).toHaveCount(0)
  await expect(overview.locator(`[data-forca-space-member="${first}"]`)).toBeVisible()

  // "+" under Tabs makes the space folder, then opens a tab in it.
  await tabs.getByRole('button', { name: 'New space tab' }).click()
  const home = overview.locator('[data-forca-space-folders] [data-forca-space-home]')
  await expect(home).toContainText('space folder')
  const tabRow = tabs.locator('[data-forca-space-tab]')
  await expect(tabRow).toHaveCount(1)

  // The project is now a space record that keeps its id, holding the project and its folder.
  const saved = (): Promise<SavedRecords> =>
    orcaPage.evaluate(() => JSON.parse(localStorage.getItem('forca.space-records.v1') ?? '{}'))
  await expect.poll(async () => (await saved()).records?.[first]?.members).toEqual([first])
  const homeRepoId = (await saved()).records?.[first]?.homeRepoId ?? ''
  expect(homeRepoId).not.toBe('')
  // The folder lives in ~/Forca/Spaces of the test's own home.
  const homeDir = await electronApp.evaluate(({ app }) => app.getPath('home'))
  const folderPath = await orcaPage.evaluate(
    (id) => window.__store?.getState().repos.find((repo) => repo.id === id)?.path ?? '',
    homeRepoId
  )
  expect(path.dirname(folderPath)).toBe(path.join(homeDir, 'Forca', 'Spaces'))
  expect(existsSync(folderPath)).toBe(true)
  // The project row and its workspaces stay listed beside the space folder.
  await expect(overview.locator(`[data-forca-space-member="${first}"]`)).toBeVisible()
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)
  // The tab opened beside the repo workspace in use, which stays in use.
  const active = (): Promise<string> =>
    orcaPage.evaluate(() => window.__store?.getState().activeWorktreeId ?? '')
  expect(await active()).toBe(repoWorkspace)

  const pane = orcaPage.locator(`[data-forca-space-side-pane="${first}"]`)
  const reopen = orcaPage.locator(`[data-forca-space-side-pane-reopen="${first}"]`)
  await expect(pane).toBeVisible()
  // ✕ closes it; the tab stays in the sidebar and a button offers the pane again.
  await pane.getByRole('button', { name: 'Close the side pane' }).click()
  await expect(pane).toHaveCount(0)
  await expect(reopen).toContainText('Space tabs · 1')
  await expect(tabRow).toHaveCount(1)

  // A click on the tab row shows it in the side pane, still beside the repo workspace.
  await tabRow.click()
  await expect(pane).toBeVisible()
  await expect(reopen).toHaveCount(0)
  expect(await active()).toBe(repoWorkspace)
  if (SCREENSHOTS) {
    await closeToasts(orcaPage)
    await orcaPage.mouse.move(600, 300)
    await orcaPage
      .locator('[data-sidebar-content-shell]')
      .screenshot({ path: path.join(SCREENSHOTS, 'spaces-sidebar-e2e.png') })
    await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'spaces-side-pane-e2e.png') })
  }

  // Closed again, the reopen button brings it back.
  await pane.getByRole('button', { name: 'Close the side pane' }).click()
  await expect(pane).toHaveCount(0)
  await closeToasts(orcaPage)
  await reopen.click()
  await expect(pane).toBeVisible()
  expect(await active()).toBe(repoWorkspace)
})
