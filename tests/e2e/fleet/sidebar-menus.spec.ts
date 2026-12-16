import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { activeRepo, reportAgent, shownSpace, turnSpacesOn } from './spaces-e2e-helpers'

// Forca fork only: right-click menus in the spaces sidebar. A chat row gets its tab's actions
// (rename, pin, close…), a folder row gets Show in Finder / Copy Path, and a page row its menu.

test('sidebar rows: chats, folders and pages have right-click menus', async ({ orcaPage }) => {
  await waitForSessionReady(orcaPage)
  const first = await activeRepo(orcaPage)
  await reportAgent(orcaPage, 'working', 'Fix checkout tax rounding')
  await turnSpacesOn(orcaPage)
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)
  const sidebar = orcaPage.locator('[data-forca-space-sidebar]')
  const menu = orcaPage.locator('[role="menu"]').first()

  // A chat row: the tab's own actions, and Rename… opens a dialog that renames the tab.
  const chat = sidebar
    .locator('[data-forca-space-chat]')
    .filter({ hasText: 'Fix checkout tax rounding' })
    .first()
  await chat.click({ button: 'right' })
  await expect(menu.getByRole('menuitem', { name: 'Pin Tab' })).toBeVisible()
  await expect(menu.getByRole('menuitem', { name: 'Close Chat' })).toBeVisible()
  await menu.getByRole('menuitem', { name: 'Rename…' }).click()
  const dialog = orcaPage.getByRole('dialog', { name: 'Rename chat' })
  await dialog.getByLabel('Chat name').fill('Tax rounding chat')
  await dialog.getByRole('button', { name: 'Rename' }).click()
  await expect(dialog).toHaveCount(0)
  await expect
    .poll(() =>
      orcaPage.evaluate(() =>
        Object.values(window.__store?.getState().unifiedTabsByWorktree ?? {})
          .flat()
          .some((tab) => tab.customLabel === 'Tax rounding chat')
      )
    )
    .toBe(true)

  // A folder row: open it in Finder, copy its path, or take it out of the space.
  await orcaPage.keyboard.press('Escape')
  await sidebar.locator(`[data-forca-space-member="${first}"] button`).first().click({
    button: 'right'
  })
  await expect(menu.getByRole('menuitem', { name: 'Show in Finder' })).toBeVisible()
  await expect(menu.getByRole('menuitem', { name: 'Copy Path' })).toBeVisible()
  await orcaPage.keyboard.press('Escape')

  // A page row under Tabs: right-click opens its menu, with Copy Link.
  const tabs = sidebar.locator(`[data-forca-sidebar-tabs="${first}"]`)
  await tabs.getByRole('button', { name: 'New tab' }).click()
  const tabRow = tabs
    .locator('[data-forca-workspace-open-tab]')
    .filter({ hasText: /New Browser Tab|New Tab|about:blank/ })
    .first()
  await expect(tabRow).toBeVisible()
  await tabRow.click({ button: 'right' })
  await expect(menu.getByRole('menuitem', { name: 'Copy Link' })).toBeVisible()
  await expect(menu.getByRole('menuitem', { name: 'Close Tab' })).toBeVisible()
})
