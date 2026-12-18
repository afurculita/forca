import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-setup'
import { pageTabId, run } from './room-tree-e2e-setup'

// Forca fork only (fleet/plans/no-tab-strip.md, step 3): with no tab strip, a sidebar row is
// dragged onto a pane. Near a pane's edge it splits that side; in the middle it moves the tab in.

/** Drags `from` with the mouse and drops it at a spot of `to` (0 to 1 on each axis). */
async function dragTo(page: Page, from: Locator, to: Locator, fx: number, fy: number) {
  const a = await from.boundingBox()
  if (!a) {
    throw new Error('Row is not laid out')
  }
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(a.x + a.width / 2 + 4, a.y + a.height / 2 + 6, { steps: 5 })
  await expect(to).toBeVisible()
  const b = await to.boundingBox()
  if (!b) {
    throw new Error('Drop target is not laid out')
  }
  await page.mouse.move(b.x + b.width * fx, b.y + b.height * fy, { steps: 20 })
  await page.mouse.up()
}

test('sidebar rows drag onto a pane edge to split it, and into a pane to move there', async ({
  electronApp,
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html')
    response.end(`<title>Page ${request.url}</title><h1>${request.url}</h1>`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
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
      const cli = path.join(process.cwd(), 'out', 'cli', 'index.js')
      await run(
        process.execPath,
        [cli, 'tab', 'create', '--url', url, '--worktree', `id:${worktreeId}`, '--json'],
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
    const paneOf = (tabId: string) =>
      orcaPage.evaluate(
        ({ id, tabId }) =>
          window.__store!.getState().unifiedTabsByWorktree[id]?.find((tab) => tab.id === tabId)
            ?.groupId ?? '',
        { id: worktreeId, tabId }
      )
    const paneCount = () =>
      orcaPage.evaluate(
        (id) => window.__store!.getState().groupsByWorktree[id]?.length ?? 0,
        worktreeId
      )
    const row = (id: string) => orcaPage.locator(`[data-forca-workspace-open-tab="${id}"]`)
    const target = (groupId: string) => orcaPage.locator(`[data-pane-drop="${groupId}"]`)
    const left = await paneOf(first)
    expect(await paneCount()).toBe(1)

    // Near the right edge: a new split on the right, with the page in it.
    await dragTo(orcaPage, row(second), target(left), 0.93, 0.5)
    await expect.poll(paneCount, T).toBe(2)
    await expect.poll(() => paneOf(second), T).not.toBe(left)
    const right = await paneOf(second)
    await expect(target(left)).toHaveCount(0)

    // In the middle of the right pane: the first page moves there.
    await dragTo(orcaPage, row(first), target(right), 0.5, 0.5)
    await expect.poll(() => paneOf(first), T).toBe(right)
    await orcaPage.screenshot({ path: '/tmp/forca-pane-drop.png' })
  } finally {
    server.close()
  }
})
