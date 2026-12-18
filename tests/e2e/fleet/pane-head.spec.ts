import { createServer } from 'node:http'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-setup'
import { pageTabId, run } from './room-tree-e2e-setup'

// Forca fork only (fleet/plans/no-tab-strip.md, step 1): with spaces mode on and "Switch tabs
// from the sidebar only", a normal workspace has no tab strip. Each pane shows a quiet head with
// the view on screen; tabs are switched from the sidebar's Tabs list. Turning the setting off
// brings the strip back.

test('a normal workspace switches tabs from the sidebar, and each pane shows a quiet head', async ({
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
    const openPage = async (name: string): Promise<string> => {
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
      let id: string | null = null
      await expect
        .poll(async () => (id = await pageTabId(orcaPage, worktreeId, url)), T)
        .not.toBeNull()
      return id ?? ''
    }
    const first = await openPage('first')
    const second = await openPage('second')

    // No tab strip: one quiet head for the one pane.
    const heads = orcaPage.locator(`[data-pane-head][data-worktree-id="${worktreeId}"]`)
    await expect(heads).toHaveCount(1, T)
    // The head carries the strip's marks, so upstream code that finds a pane's top row finds it.
    await expect(
      orcaPage.locator('[data-tab-group-strip-id]:not([data-pane-head]):visible')
    ).toHaveCount(0)
    await expect(heads).toHaveAttribute('data-tab-group-strip-id', /.+/)

    // Tabs are switched from the sidebar; the head names the view on screen.
    const row = (id: string) => orcaPage.locator(`[data-forca-workspace-open-tab="${id}"]`)
    await row(first).click()
    await expect(heads.locator(`[data-pane-head-title="${first}"]`)).toBeVisible(T)
    await row(second).click()
    await expect(heads.locator(`[data-pane-head-title="${second}"]`)).toBeVisible(T)
    await expect(heads.locator('[data-pane-head-title]')).toContainText('Page /second')

    // Its buttons show on hover. ✕ closes the view on screen.
    await heads.hover()
    await heads.locator(`[data-pane-head-close="${second}"]`).click()
    await expect(row(second)).toHaveCount(0, T)
    await expect(heads.locator(`[data-pane-head-title="${second}"]`)).toHaveCount(0)

    // Split right: two heads, and the focused pane's head gets the line.
    await row(first).click()
    await heads.hover()
    await heads.locator('[data-pane-head-split]').click()
    await expect(heads).toHaveCount(2, T)
    await expect(orcaPage.locator('[data-pane-head-focused]')).toHaveCount(1, T)
    await orcaPage.screenshot({ path: '/tmp/forca-pane-head.png' })

    // The setting off brings the strip back.
    await orcaPage.evaluate(() => window.__forcaSpaces?.store.setState({ sidebarOnlyTabs: false }))
    await expect(heads).toHaveCount(0, T)
    await expect(orcaPage.locator('[data-tab-group-strip-id]:visible').first()).toBeVisible(T)
  } finally {
    server.close()
  }
})

// Step 2: the head's menu (⋯ or right-click) holds the tab's items and the pane's, and a terminal
// is renamed in place by double-clicking its title, from the menu, or with ⌘R.
test("the pane head's menu pins and closes a split pane, and its title renames in place", async ({
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  await waitForSessionReady(orcaPage)
  const worktreeId = await waitForActiveWorktree(orcaPage)
  await turnSpacesOn(orcaPage, { sidebarOnlyTabs: true })
  const terminal = await orcaPage.evaluate((id) => {
    const state = window.__store!.getState()
    const tab = (state.unifiedTabsByWorktree[id] ?? []).find(
      (entry) => entry.contentType === 'terminal'
    )
    if (tab) {
      state.activateTab(tab.id, { worktreeId: id })
    }
    return tab?.id ?? ''
  }, worktreeId)
  expect(terminal).toBeTruthy()
  const heads = orcaPage.locator(`[data-pane-head][data-worktree-id="${worktreeId}"]`)
  const title = heads.locator(`[data-pane-head-title="${terminal}"]`)
  await expect(title).toBeVisible(T)
  const input = heads.locator('[data-pane-head-rename]')

  // Double-click the title, type, Enter.
  await title.dblclick()
  await expect(input).toBeFocused(T)
  await input.fill('api server')
  await input.press('Enter')
  await expect(title).toContainText('api server', T)
  await expect(orcaPage.locator(`[data-forca-workspace-open-tab="${terminal}"]`)).toContainText(
    'api server'
  )

  // ⌘R opens the same rename; Escape leaves the name as it was.
  await orcaPage.locator('.xterm').first().click()
  await orcaPage.keyboard.press('Meta+r')
  await expect(input).toBeFocused(T)
  await input.press('Escape')
  await expect(input).toHaveCount(0)
  await expect(title).toContainText('api server')

  // Right-click the head: the tab's menu. Pin Tab pins it.
  await heads.click({ button: 'right' })
  const menu = orcaPage.locator('[data-pane-head-menu]')
  await expect(menu).toBeVisible(T)
  await menu.getByRole('menuitem', { name: 'Pin Tab' }).click()
  await expect
    .poll(() =>
      orcaPage.evaluate(
        ({ id, tabId }) =>
          window.__store!.getState().unifiedTabsByWorktree[id]?.find((tab) => tab.id === tabId)
            ?.isPinned === true,
        { id: worktreeId, tabId: terminal }
      )
    )
    .toBe(true)

  // ⋯ › Rename… renames in place too.
  await heads.hover()
  await heads.locator('[data-pane-head-more]').click()
  await menu.getByRole('menuitem', { name: 'Rename…' }).click()
  await expect(input).toBeFocused(T)
  await input.press('Escape')

  // Split, then close the new pane from its head's menu.
  await heads.hover()
  await heads.locator('[data-pane-head-split]').click()
  await expect(heads).toHaveCount(2, T)
  const second = heads.nth(1)
  await second.hover()
  await second.locator('[data-pane-head-more]').click()
  await menu.locator('[data-pane-head-close-pane]').click()
  await expect(heads).toHaveCount(1, T)
  await expect(title).toBeVisible()
})
