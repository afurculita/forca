import path from 'node:path'
import { createServer, type Server } from 'node:http'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { activeRepo, closeToasts, shownSpace, turnSpacesOn } from './spaces-e2e-helpers'

// Forca fork only (fleet/plans/space-folders.md, "Sort and tidy"): the Tabs header's menu sorts
// and groups the sidebar's tab lists, closes duplicates with Undo, and keeps the auto-tidy choice.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

function servePages(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>${(request.url ?? '/').slice(1)}</title><h1>${request.url}</h1>`)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

function openPage(page: Page, worktreeId: string, url: string): Promise<void> {
  return page.evaluate(
    ({ worktreeId, url }) => {
      window.__store?.getState().createBrowserTab(worktreeId, url, {
        browserRuntimeEnvironmentId: null
      })
    },
    { worktreeId, url }
  )
}

function pageCount(page: Page, worktreeId: string, pathname: string): Promise<number> {
  return page.evaluate(
    ({ worktreeId, pathname }) =>
      (window.__store?.getState().browserTabsByWorktree[worktreeId] ?? []).filter((tab) =>
        tab.url.endsWith(pathname)
      ).length,
    { worktreeId, pathname }
  )
}

test('sort, group, close duplicates with Undo, and auto-tidy', async ({ orcaPage }) => {
  const { server, base } = await servePages()
  try {
    await waitForSessionReady(orcaPage)
    const first = await activeRepo(orcaPage)
    const main = await orcaPage.evaluate(() => window.__store?.getState().activeWorktreeId ?? '')
    await turnSpacesOn(orcaPage)
    await expect.poll(() => shownSpace(orcaPage)).toBe(first)
    await openPage(orcaPage, main, `${base}/zeta`)
    await openPage(orcaPage, main, `${base}/alpha`)
    await openPage(orcaPage, main, `${base}/alpha`)
    const list = orcaPage.locator(`[data-forca-workspace-open-tabs="${main}"]`)
    const pageRows = list
      .locator('[data-forca-workspace-open-tab]')
      .filter({ hasText: /zeta|alpha/ })
    await expect(pageRows).toHaveCount(3)
    await expect(pageRows.first()).toContainText('zeta')

    // Sort by title.
    const menuButton = orcaPage.locator('[data-forca-tabs-tidy-menu]')
    // Pages that finish loading take keyboard focus, which closes an open menu: wait for them.
    await expect
      .poll(() =>
        orcaPage.evaluate(
          (main) =>
            (window.__store?.getState().browserTabsByWorktree[main] ?? []).filter(
              (tab) => !tab.loading && (tab.title === 'zeta' || tab.title === 'alpha')
            ).length,
          main
        )
      )
      .toBe(3)
    await orcaPage.waitForTimeout(500)
    await menuButton.click()
    await orcaPage.getByRole('menuitemradio', { name: 'Title' }).click()
    await orcaPage.keyboard.press('Escape')
    await expect(pageRows.first()).toContainText('alpha')
    await expect(pageRows.last()).toContainText('zeta')

    // Group by site: the pages sit under their site, the terminal under Terminals.
    await menuButton.click()
    await orcaPage.getByRole('menuitem', { name: /^Group:/ }).click()
    await orcaPage.getByRole('menuitemradio', { name: 'By site' }).click()
    await orcaPage.keyboard.press('Escape')
    await expect(list).toContainText('127.0.0.1')
    await expect(list).toContainText('Terminals')
    if (SCREENSHOTS) {
      await orcaPage
        .locator(`[data-forca-space-overview="${first}"]`)
        .screenshot({ path: path.join(SCREENSHOTS, 'tabs-tidy-grouped.png') })
    }

    // Close duplicates: one copy of /alpha goes; Undo brings it back.
    await closeToasts(orcaPage)
    await menuButton.click()
    if (SCREENSHOTS) {
      await orcaPage
        .locator('[data-forca-tabs-tidy-list]')
        .screenshot({ path: path.join(SCREENSHOTS, 'tabs-tidy-menu.png') })
    }
    const duplicates = orcaPage.locator('[data-forca-tabs-clear="duplicates"]')
    await expect(duplicates).toContainText('1')
    await duplicates.click()
    await expect.poll(() => pageCount(orcaPage, main, '/alpha')).toBe(1)
    await orcaPage.getByRole('button', { name: 'Undo' }).click()
    await expect.poll(() => pageCount(orcaPage, main, '/alpha')).toBe(2)
    await expect
      .poll(() =>
        orcaPage.evaluate(
          (main) =>
            (window.__store?.getState().browserTabsByWorktree[main] ?? []).every(
              (tab) => !tab.loading
            ),
          main
        )
      )
      .toBe(true)
    await orcaPage.waitForTimeout(500)

    // Auto-tidy: the choice shows in the menu and stays after the menu closes.
    await menuButton.click()
    await orcaPage.locator('[data-forca-tabs-auto-tidy]').click()
    await orcaPage.getByRole('menuitemradio', { name: 'After 1 day' }).click()
    await orcaPage.keyboard.press('Escape')
    await menuButton.click()
    await expect(orcaPage.locator('[data-forca-tabs-auto-tidy]')).toContainText('After 1 day')
    // Saved a moment later, for every window.
    await expect
      .poll(() =>
        orcaPage.evaluate(
          () => JSON.parse(localStorage.getItem('forca.tab-tidy.v1') ?? '{}').autoCloseAfter
        )
      )
      .toBe('1d')
  } finally {
    server.close()
  }
})
