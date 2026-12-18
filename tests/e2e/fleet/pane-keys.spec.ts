import { createServer } from 'node:http'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-setup'
import { pageTabId, run } from './room-tree-e2e-setup'

// Forca fork only (fleet/plans/no-tab-strip.md, step 4): with tabs switched from the sidebar,
// Ctrl+1–9 and next/previous tab follow the sidebar's rows, not a strip's order.

test('tab keys follow the sidebar order when panes show heads', async ({
  electronApp,
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (address === null || typeof address === 'string') {
    throw new Error('The test server has no port.')
  }
  const base = `http://127.0.0.1:${address.port}`
  try {
    await waitForSessionReady(orcaPage)
    const worktreeId = await waitForActiveWorktree(orcaPage)
    await turnSpacesOn(orcaPage, { sidebarOnlyTabs: true })
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = {
      ...Object.fromEntries(
        Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
      ),
      ORCA_USER_DATA_PATH: userDataPath
    }
    const openPage = async (name: string): Promise<void> => {
      const url = `${base}/${name}`
      await run(
        process.execPath,
        [
          path.join(process.cwd(), 'out', 'cli', 'index.js'),
          'tab',
          'create',
          '--url',
          url,
          '--worktree',
          `id:${worktreeId}`,
          '--json'
        ],
        { env }
      )
      await expect.poll(() => pageTabId(orcaPage, worktreeId, url), T).not.toBeNull()
    }
    await openPage('one')
    await openPage('two')

    // The Tabs list's rows, top to bottom: the order the keys follow.
    const rows = orcaPage.locator('[data-forca-space-sidebar] [data-forca-workspace-open-tab]')
    await expect.poll(() => rows.count(), T).toBeGreaterThanOrEqual(3)
    const order = await rows.evaluateAll((all) =>
      all.map((row) => row.getAttribute('data-forca-workspace-open-tab') ?? '')
    )
    const heads = orcaPage.locator(`[data-pane-head][data-worktree-id="${worktreeId}"]`)
    const shows = (id: string) =>
      expect(heads.locator(`[data-pane-head-title="${id}"]`)).toBeVisible(T)

    await orcaPage.locator(`[data-forca-workspace-open-tab="${order[0]}"]`).click()
    await shows(order[0]!)

    // Next and previous tab step through the rows and wrap at the ends. Test profiles carry the
    // older keys (LEGACY_TAB_SWITCH_BINDINGS): ⌘⌥] and ⌘⌥[ step through every tab, ⌘⇧] and ⌘⇧[
    // through tabs of the same kind. Playwright's own ⌘-bracket keys never reach the page on
    // macOS, so the key event is sent to the page directly; the app's key listener takes it as it
    // takes a typed one.
    const step = async (
      code: 'BracketRight' | 'BracketLeft',
      modifier: 'altKey' | 'shiftKey'
    ): Promise<void> => {
      await heads.first().locator('[data-pane-head-title]').click()
      await orcaPage.evaluate(
        ({ keyCode, mod }) => {
          document.body.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: keyCode === 'BracketRight' ? ']' : '[',
              code: keyCode,
              metaKey: true,
              [mod]: true,
              bubbles: true,
              cancelable: true
            })
          )
        },
        { keyCode: code, mod: modifier }
      )
    }
    await step('BracketRight', 'altKey')
    await shows(order[1]!)
    await step('BracketRight', 'altKey')
    await shows(order[2]!)
    await step('BracketLeft', 'altKey')
    await shows(order[1]!)
    await step('BracketLeft', 'altKey')
    await step('BracketLeft', 'altKey')
    await shows(order.at(-1)!)

    // Same kind: from a page, the next page; the terminal row is skipped.
    const kinds = await orcaPage.evaluate(
      ({ id, ids }) => {
        const tabs = window.__store!.getState().unifiedTabsByWorktree[id] ?? []
        return ids.map((tabId) => tabs.find((tab) => tab.id === tabId)?.contentType ?? '')
      },
      { id: worktreeId, ids: order }
    )
    const pages = order.filter((_, index) => kinds[index] === 'browser')
    expect(pages.length).toBeGreaterThanOrEqual(2)
    await orcaPage.locator(`[data-forca-workspace-open-tab="${pages[0]}"]`).click()
    await shows(pages[0]!)
    await step('BracketRight', 'shiftKey')
    await shows(pages[1]!)
    await step('BracketRight', 'shiftKey')
    await shows(pages.length > 2 ? pages[2]! : pages[0]!)

    // Ctrl+1–9 pick a row by its place. The main process reads those keys and sends the window
    // `ui:jumpToTabIndex`; Playwright's key presses skip that step, so the test sends it.
    const digit = async (index: number): Promise<void> => {
      await electronApp.evaluate(({ BrowserWindow }, tabIndex) => {
        for (const window of BrowserWindow.getAllWindows()) {
          window.webContents.send('ui:jumpToTabIndex', tabIndex)
        }
      }, index)
    }
    await digit(0)
    await shows(order[0]!)
    await digit(2)
    await shows(order[2]!)

    // From a new empty pane, a digit shows the tab in its own pane, which takes focus.
    await heads.first().hover()
    await heads.first().locator('[data-pane-head-split]').click()
    await expect(heads).toHaveCount(2, T)
    await heads.nth(1).click()
    await digit(1)
    await expect(heads.first().locator(`[data-pane-head-title="${order[1]}"]`)).toBeVisible(T)
    await expect(heads.first()).toHaveAttribute('data-pane-head-focused', '', T)
  } finally {
    server.close()
  }
})
