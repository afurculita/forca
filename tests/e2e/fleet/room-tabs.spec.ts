import { createServer } from 'node:http'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { makeChatRoom } from './chat-room-hook'
import { dragRowTo, pageTabId, run, startChat, stubPathEnv } from './room-tree-e2e-setup'
import { roomTab, roomTabIds, roomTabRow, selectedRoomTab } from './room-tabs-e2e'

// Forca fork only (fleet/plans/simple-screens.md, build step 1): a room's things are tabs. Its
// right side shows a tab row of them, and the sidebar rows under the chat match it: the same flat
// order, grouped by pane, one row lit per pane. A row and a tab select the same thing. A page the
// agent opens joins as an unselected tab with the blue dot on its tab and its row.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

test.use({ orcaAppExtraEnv: stubPathEnv })

test("a room's things are tabs, and its sidebar rows match them", async ({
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
  const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
  try {
    await waitForSessionReady(orcaPage)
    await waitForActiveWorktree(orcaPage)
    const chat = await startChat(orcaPage, 'room')
    const key = `session:${chat.sessionId}`
    const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
    const env = {
      ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('ORCA_'))),
      ORCA_USER_DATA_PATH: userDataPath
    }
    const cli = (args: string[], extra: Record<string, string>) =>
      run(process.execPath, [path.join(process.cwd(), 'out', 'cli', 'index.js'), ...args], {
        env: { ...env, ...extra }
      })
    const where = ['--worktree', `id:${chat.worktreeId}`, '--json']
    const asChat = { ORCA_AGENT_SESSION_ID: chat.sessionId }
    const openPage = async (name: string, extra: Record<string, string>): Promise<string> => {
      await cli(['tab', 'create', '--url', `${base}/${name}`, ...where], extra)
      let id: string | null = null
      await expect
        .poll(async () => (id = await pageTabId(orcaPage, chat.worktreeId, `${base}/${name}`)), T)
        .not.toBeNull()
      return id ?? ''
    }

    // The chat starts a terminal; a script in it opens a page; the chat opens another page.
    const made = await cli(['terminal', 'create', ...where], asChat)
    const terminal = /"tabId"\s*:\s*"([^"]+)"/.exec(made.stdout)?.[1] ?? ''
    expect(terminal).toBeTruthy()
    const tree = orcaPage.locator(`[data-forca-space-chats] [data-chat-room-tree="${key}"]`)
    const row = (id: string) => tree.locator(`[data-chat-room-tree-row="${id}"]`)
    await expect(row(terminal)).toBeVisible(T)
    const served = await openPage('served', { ORCA_TAB_ID: terminal })
    const docs = await openPage('docs', asChat)
    await makeChatRoom(orcaPage, key)
    await row(served).click()

    // The right side has a tab row with the room's three things; the chat is not a tab.
    const strip = roomTabRow(orcaPage)
    await expect(strip).toHaveCount(1, T)
    await expect(selectedRoomTab(strip, served)).toBeVisible(T)
    await expect.poll(() => roomTabIds(strip), T).toHaveLength(3)
    const rowIds = () =>
      tree
        .locator('[data-chat-room-tree-row]')
        .evaluateAll((rows) => rows.map((entry) => entry.getAttribute('data-chat-room-tree-row')))
    const expectTabNamedLikeRow = async (id: string, title: string): Promise<void> => {
      await expect(roomTab(strip, id)).toContainText(title, T)
      await expect(roomTab(strip, id)).not.toContainText('·')
      await expect(row(id)).toContainText(title, T)
    }
    // The rows are flat and in the tab row's order.
    await expect.poll(rowIds, T).toEqual(await roomTabIds(strip))
    // Each page tab says what its sidebar row says: the page's title, never the agent or its state
    // ("Claude · done") in its place (FOR-461).
    await expectTabNamedLikeRow(served, 'Page /served')
    await expectTabNamedLikeRow(docs, 'Page /docs')

    // A row selects its tab; a tab lights its row. One row is lit at a time per pane.
    await row(terminal).click()
    await expect(selectedRoomTab(strip, terminal)).toBeVisible(T)
    await expect(row(terminal)).toHaveAttribute('aria-current', 'true', T)
    await roomTab(strip, docs).click()
    await expect(selectedRoomTab(strip, docs)).toBeVisible(T)
    await expect(row(docs)).toHaveAttribute('aria-current', 'true', T)
    await expect(tree.locator('[data-chat-room-tree-row][aria-current="true"]')).toHaveCount(1)

    // The agent opens a page: it joins at the end as an unselected tab, with the blue dot on its
    // tab and its row. The screen does not change.
    const later = await openPage('later', asChat)
    await expect(roomTab(strip, later)).toBeVisible(T)
    await expect(roomTab(strip, later)).toHaveAttribute('data-room-new', '', T)
    await expect(row(later).locator('[data-chat-room-tree-new]')).toBeVisible(T)
    await expect(selectedRoomTab(strip, docs)).toBeVisible()
    await expect.poll(async () => (await roomTabIds(strip)).at(-1), T).toBe(later)
    await expect.poll(rowIds, T).toEqual(await roomTabIds(strip))
    await expectTabNamedLikeRow(later, 'Page /later')
    await orcaPage.screenshot({ path: '/tmp/forca-room-tabs.png' })
    // Looking at it takes the dot away from both.
    await roomTab(strip, later).click()
    await expect(roomTab(strip, later)).not.toHaveAttribute('data-room-new', '', T)
    await expect(row(later).locator('[data-chat-room-tree-new]')).toHaveCount(0, T)

    // Two panes on the right: the rows group by pane with a line between, one row lit per pane.
    const right = (await strip.getAttribute('data-tab-group-strip-id')) ?? ''
    const bottom = await orcaPage.evaluate(
      ({ worktreeId, right }) =>
        window.__store?.getState().createEmptySplitGroup(worktreeId, right, 'down') ?? '',
      { worktreeId: chat.worktreeId, right }
    )
    expect(bottom).toBeTruthy()
    await expect(roomTabRow(orcaPage, bottom)).toBeVisible(T)
    await dragRowTo(orcaPage, row(terminal), orcaPage.locator(`[data-room-pane-drop="${bottom}"]`))
    await expect(selectedRoomTab(roomTabRow(orcaPage, bottom), terminal)).toBeVisible(T)
    await expect(tree.locator('[data-chat-room-tree-pane]')).toHaveCount(2, T)
    await expect(tree.locator('[data-chat-room-part-break="2"]')).toHaveText('Part 2')
    await expect(
      tree.locator('[data-chat-room-tree-pane="1"] [data-chat-room-tree-row]')
    ).toHaveCount(1)
    await expect(tree.locator('[data-chat-room-tree-row][aria-current="true"]')).toHaveCount(2, T)
    await orcaPage.screenshot({ path: '/tmp/forca-room-tabs-panes.png' })
  } finally {
    server.close()
  }
})
