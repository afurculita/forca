import { mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createServer, type Server } from 'node:http'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { activeRepo, closeToasts, shownSpace, turnSpacesOn } from './spaces-e2e-helpers'

// Forca fork only (fleet/plans/space-folders.md): Tabs in the sidebar lists what is open in the
// workspace on screen (pages, terminals, files), so every open tab has a row, and "+" opens a page
// there. Pages that were space tabs (the space folder's pages) move once into the workspace in use.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

function servePage(title = 'Repo page'): Promise<{ server: Server; base: string }> {
  const server = createServer((_request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>${title}</title><h1 style="margin:40px">${title}</h1>`)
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
    // A page read from a file on this Mac.
    const htmlPath = path.join(
      mkdtempSync(path.join(os.tmpdir(), 'forca-local-page-')),
      'notes.html'
    )
    writeFileSync(htmlPath, '<title>Local notes</title><h1>Local notes</h1>')
    const localTab = await openPage(orcaPage, main, pathToFileURL(htmlPath).href)

    const overview = orcaPage.locator(`[data-forca-space-overview="${first}"]`)
    const open = overview.locator(`[data-forca-workspace-open-tabs="${main}"]`)
    const row = (tabId: string) => open.locator(`[data-forca-workspace-open-tab="${tabId}"]`)
    await expect(row(terminalTab)).toBeVisible()
    await expect(row(pageTab)).toContainText('Repo page')
    await expect(row(otherTab)).toBeVisible()
    // It has a file icon and its own "Local pages" section, after the other tabs.
    await expect(row(localTab).locator('[data-forca-local-page-icon]')).toBeVisible()
    await expect(row(pageTab).locator('[data-forca-local-page-icon]')).toHaveCount(0)
    await expect(open).toContainText('Local pages')
    const order = await open
      .locator('[data-forca-workspace-open-tab]')
      .evaluateAll((rows) =>
        rows.map((element) => element.getAttribute('data-forca-workspace-open-tab'))
      )
    expect(order.at(-1)).toBe(localTab)
    if (SCREENSHOTS) {
      await closeToasts(orcaPage)
      await overview.screenshot({ path: path.join(SCREENSHOTS, 'sidebar-tabs.png') })
    }

    // Clicking a row shows that tab.
    await row(terminalTab).click()
    await expect.poll(() => activeTabOf(orcaPage, main)).toBe(terminalTab)
    await row(pageTab).click()
    await expect.poll(() => activeTabOf(orcaPage, main)).toBe(pageTab)

    // Right-click opens the row's menu where the mouse is, with the page's actions.
    await closeToasts(orcaPage)
    const rowBox = await row(pageTab).boundingBox()
    await row(pageTab).click({ button: 'right', position: { x: 60, y: 12 } })
    for (const name of [
      'Copy Link',
      'Open in Default Browser',
      'Duplicate',
      'Pin Tab',
      'Close Other Tabs'
    ]) {
      await expect(orcaPage.getByRole('menuitem', { name })).toBeVisible()
    }
    const menuBox = await orcaPage.getByRole('menu').boundingBox()
    expect(Math.abs((menuBox?.x ?? 0) - ((rowBox?.x ?? 0) + 60))).toBeLessThan(12)
    expect(Math.abs((menuBox?.y ?? 0) - ((rowBox?.y ?? 0) + 12))).toBeLessThan(12)
    if (SCREENSHOTS) {
      await orcaPage
        .getByRole('menu')
        .screenshot({ path: path.join(SCREENSHOTS, 'sidebar-tab-menu.png') })
    }
    await orcaPage.keyboard.press('Escape')
    // A local page's menu also copies its path and reveals it in Finder.
    await row(localTab).click({ button: 'right' })
    await expect(orcaPage.getByRole('menuitem', { name: 'Copy Path' })).toBeVisible()
    await expect(orcaPage.getByRole('menuitem', { name: /^Reveal in / })).toBeVisible()
    await orcaPage.keyboard.press('Escape')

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

    // "+" opens a page in the workspace on screen, which stays in use.
    const pages = (): Promise<number> =>
      orcaPage.evaluate(
        (main) => window.__store?.getState().browserTabsByWorktree[main]?.length ?? 0,
        main
      )
    const before = await pages()
    await overview
      .locator(`[data-forca-sidebar-tabs="${first}"]`)
      .getByRole('button', { name: 'New tab' })
      .click()
    await expect.poll(pages).toBe(before + 1)
    expect(await orcaPage.evaluate(() => window.__store?.getState().activeWorktreeId)).toBe(main)
  } finally {
    server.close()
  }
})

test('pages that were space tabs move once into the workspace in use', async ({ orcaPage }) => {
  const { server, base } = await servePage('Folder page')
  try {
    await waitForSessionReady(orcaPage)
    const first = await activeRepo(orcaPage)
    const main = await orcaPage.evaluate(() => window.__store?.getState().activeWorktreeId ?? '')
    await turnSpacesOn(orcaPage)
    await expect.poll(() => shownSpace(orcaPage)).toBe(first)
    const overview = orcaPage.locator(`[data-forca-space-overview="${first}"]`)

    // A space folder, made by "New empty folder", holding two pages as before the change.
    await overview.getByRole('button', { name: 'Add a folder' }).click()
    await orcaPage.getByRole('menuitem', { name: 'New empty folder…' }).click()
    await orcaPage.getByPlaceholder('Notes').fill('Notes')
    await orcaPage.keyboard.press('Enter')
    const home = overview.locator('[data-forca-space-folders] [data-forca-space-home]')
    await expect(home).toHaveCount(1)
    const homeId = (await home.getAttribute('data-forca-space-home')) ?? ''
    expect(homeId).toBeTruthy()
    const pagesOf = (worktreeId: string): Promise<string[]> =>
      orcaPage.evaluate(
        (worktreeId) =>
          (window.__store?.getState().browserTabsByWorktree[worktreeId] ?? []).map(
            (page) => page.url
          ),
        worktreeId
      )
    await orcaPage.evaluate(
      ({ homeId, base }) => {
        for (const url of [`${base}/a`, `${base}/b`]) {
          window.__store?.getState().createBrowserTab(homeId, url, {
            activate: false,
            browserRuntimeEnvironmentId: null
          })
        }
        // As on a profile from before the change.
        localStorage.removeItem('forca.space-tabs-retired.v1')
      },
      { homeId, base }
    )
    await expect.poll(() => pagesOf(homeId)).toHaveLength(2)

    // In the space's other workspace, they move there and list under Tabs.
    await overview
      .locator('[data-forca-space-folders] [data-forca-space-workspace]')
      .filter({ hasText: 'e2e-secondary' })
      .click()
    const secondary = await orcaPage.evaluate(
      () => window.__store?.getState().activeWorktreeId ?? ''
    )
    expect(secondary).not.toBe(main)
    await expect.poll(() => pagesOf(homeId)).toHaveLength(0)
    await expect
      .poll(() => pagesOf(secondary))
      .toEqual(expect.arrayContaining([`${base}/a`, `${base}/b`]))
    await expect(orcaPage.getByText(/Your 2 space tabs are now tabs of/)).toBeVisible()
    await expect(
      overview.locator(
        `[data-forca-workspace-open-tabs="${secondary}"] [data-forca-workspace-open-tab]`
      )
    ).not.toHaveCount(0)

    // Only once: a page opened in the folder later stays there.
    await orcaPage.evaluate(
      ({ homeId, base }) =>
        window.__store?.getState().createBrowserTab(homeId, `${base}/c`, {
          activate: false,
          browserRuntimeEnvironmentId: null
        }),
      { homeId, base }
    )
    await overview.locator(`[data-forca-space-workspace="${main}"]`).first().click()
    await expect
      .poll(() => orcaPage.evaluate(() => window.__store?.getState().activeWorktreeId))
      .toBe(main)
    await orcaPage.waitForTimeout(500)
    expect(await pagesOf(homeId)).toEqual([`${base}/c`])
  } finally {
    server.close()
  }
})
