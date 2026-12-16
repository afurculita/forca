import path from 'node:path'
import { createServer, type Server } from 'node:http'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { activeRepo, closeToasts, shownSpace, turnSpacesOn } from './spaces-e2e-helpers'

// Forca fork only (fleet/plans/space-folders.md): under Tabs, the sidebar lists the rest of what
// is open in the workspace on screen — pages, terminals, files — so every open tab has a row.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

function servePage(): Promise<{ server: Server; base: string }> {
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end('<title>Repo page</title><h1 style="margin:40px">Repo page</h1>')
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

/** Opens a page in a workspace and returns its tab strip tab id, once the strip has it. */
async function openPage(page: Page, worktreeId: string, url: string): Promise<string> {
  const pageId = await page.evaluate(
    ({ worktreeId, url }) =>
      window.__store?.getState().createBrowserTab(worktreeId, url, {
        browserRuntimeEnvironmentId: null
      })?.id ?? '',
    { worktreeId, url }
  )
  expect(pageId).toBeTruthy()
  const tabOf = (): Promise<string> =>
    page.evaluate(
      ({ worktreeId, pageId }) =>
        window.__store
          ?.getState()
          .unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.entityId === pageId)?.id ?? '',
      { worktreeId, pageId }
    )
  await expect.poll(tabOf).not.toBe('')
  return tabOf()
}

function activeTabOf(page: Page, worktreeId: string): Promise<string | null> {
  return page.evaluate((worktreeId) => {
    const state = window.__store?.getState()
    const groupId = state?.activeGroupIdByWorktree[worktreeId]
    return (
      state?.groupsByWorktree[worktreeId]?.find((group) => group.id === groupId)?.activeTabId ??
      null
    )
  }, worktreeId)
}

test('the sidebar lists every page and terminal open in the workspace on screen', async ({
  orcaPage
}) => {
  const { server, base } = await servePage()
  try {
    await waitForSessionReady(orcaPage)
    const first = await activeRepo(orcaPage)
    const main = await orcaPage.evaluate(() => window.__store?.getState().activeWorktreeId ?? '')
    const terminalTab = await orcaPage.evaluate(
      (main) =>
        window.__store
          ?.getState()
          .unifiedTabsByWorktree[main]?.find((tab) => tab.contentType === 'terminal')?.id ?? '',
      main
    )
    expect(terminalTab).toBeTruthy()
    await turnSpacesOn(orcaPage)
    await expect.poll(() => shownSpace(orcaPage)).toBe(first)
    const pageTab = await openPage(orcaPage, main, `${base}/one`)
    const otherTab = await openPage(orcaPage, main, `${base}/two`)

    const overview = orcaPage.locator(`[data-forca-space-overview="${first}"]`)
    const open = overview.locator(`[data-forca-workspace-open-tabs="${main}"]`)
    const row = (tabId: string) => open.locator(`[data-forca-workspace-open-tab="${tabId}"]`)
    await expect(row(terminalTab)).toBeVisible()
    await expect(row(pageTab)).toContainText('Repo page')
    await expect(row(otherTab)).toBeVisible()
    if (SCREENSHOTS) {
      await closeToasts(orcaPage)
      await overview.screenshot({ path: path.join(SCREENSHOTS, 'space-tabs-workspace-open.png') })
    }

    // Clicking a row shows that tab.
    await row(terminalTab).click()
    await expect.poll(() => activeTabOf(orcaPage, main)).toBe(terminalTab)
    await row(pageTab).click()
    await expect.poll(() => activeTabOf(orcaPage, main)).toBe(pageTab)

    // Pinned from the row's menu, it moves up into the space tabs.
    await closeToasts(orcaPage)
    await row(pageTab).click({ button: 'right' })
    await orcaPage.getByRole('menuitem', { name: 'Make it a space tab' }).click()
    await expect(row(pageTab)).toHaveCount(0)
    await expect(overview.locator(`[data-forca-space-tab-ref="${pageTab}"]`)).toBeVisible()

    // × closes the tab itself.
    await row(otherTab).hover()
    await row(otherTab).getByRole('button', { name: 'Close tab' }).click()
    await expect(row(otherTab)).toHaveCount(0)
    await expect
      .poll(() =>
        orcaPage.evaluate(
          ({ main, id }) =>
            window.__store?.getState().unifiedTabsByWorktree[main]?.some((tab) => tab.id === id),
          { main, id: otherTab }
        )
      )
      .toBe(false)
  } finally {
    server.close()
  }
})
