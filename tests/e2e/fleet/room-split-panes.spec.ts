import { createServer } from 'node:http'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { makeChatRoom } from './chat-room-hook'
import { dragRowTo, pageTabId, run, startChat, stubPathEnv } from './room-tree-e2e-helpers'

// Forca fork only (fleet/plans/room-tree.md, step 8).
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

test.use({ orcaAppExtraEnv: stubPathEnv })

// LOCAL-313: with no tab strip, a split room moves a view between its panes by dragging its
// sidebar row onto a pane or from the pane head's menu, and the head closes its pane.
test('a split room moves views between panes and closes a pane', async ({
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
    const made = await cli(['terminal', 'create', ...where], {
      ORCA_AGENT_SESSION_ID: chat.sessionId
    })
    const terminal = /"tabId"\s*:\s*"([^"]+)"/.exec(made.stdout)?.[1] ?? ''
    expect(terminal).toBeTruthy()
    const tree = orcaPage.locator(`[data-forca-space-chats] [data-chat-room-tree="${key}"]`)
    await expect(tree.locator(`[data-chat-room-tree-row="${terminal}"]`)).toBeVisible(T)
    await cli(['tab', 'create', '--url', `${base}/panes`, ...where], { ORCA_TAB_ID: terminal })
    let page = ''
    await expect
      .poll(
        async () => (page = (await pageTabId(orcaPage, chat.worktreeId, `${base}/panes`)) ?? ''),
        T
      )
      .not.toBe('')
    await makeChatRoom(orcaPage, key)
    await tree.locator(`[data-chat-room-tree-row="${terminal}"]`).click()
    const heads = orcaPage.locator('[data-room-view-head]')
    await expect(heads.locator(`[data-room-view-current="${terminal}"]`)).toBeVisible(T)
    const right = (await heads.first().getAttribute('data-room-view-head')) ?? ''
    // One pane: no pane buttons.
    await expect(orcaPage.locator('[data-room-pane-close]')).toHaveCount(0)

    // The room's right side splits down.
    const bottom = await orcaPage.evaluate(
      ({ worktreeId, right }) =>
        window.__store?.getState().createEmptySplitGroup(worktreeId, right, 'down') ?? '',
      { worktreeId: chat.worktreeId, right }
    )
    expect(bottom).toBeTruthy()
    const head = (groupId: string) => orcaPage.locator(`[data-room-view-head="${groupId}"]`)
    await expect(head(bottom)).toBeVisible(T)
    await expect(head(right).locator(`[data-room-pane-close="${right}"]`)).toBeVisible()
    const groupOf = (tabId: string) =>
      orcaPage.evaluate(
        ({ worktreeId, tabId }) =>
          window.__store
            ?.getState()
            .unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.id === tabId)?.groupId ?? null,
        { worktreeId: chat.worktreeId, tabId }
      )

    // Drag the page's row onto the bottom pane: it moves there and shows.
    await dragRowTo(
      orcaPage,
      tree.locator(`[data-chat-room-tree-row="${page}"]`),
      orcaPage.locator(`[data-room-pane-drop="${bottom}"]`)
    )
    await expect.poll(() => groupOf(page), T).toBe(bottom)
    await expect(head(bottom).locator(`[data-room-view-current="${page}"]`)).toBeVisible(T)
    await expect(orcaPage.locator('[data-room-pane-drop]')).toHaveCount(0)

    // The bottom head's menu moves it back up; the bottom pane, now empty, closes.
    await head(bottom).locator(`[data-room-pane-move="${bottom}"]`).click()
    await orcaPage.locator(`[data-room-pane-move-to="${right}"]`).click()
    await expect.poll(() => groupOf(page), T).toBe(right)
    await expect(head(right).locator(`[data-room-view-current="${page}"]`)).toBeVisible(T)
    await expect(head(bottom)).toHaveCount(0, T)

    // Split again, move the page down from the top head's menu, then close the bottom pane from
    // its head: the page moves up instead of closing.
    const again = await orcaPage.evaluate(
      ({ worktreeId, right }) =>
        window.__store?.getState().createEmptySplitGroup(worktreeId, right, 'down') ?? '',
      { worktreeId: chat.worktreeId, right }
    )
    await expect(head(again)).toBeVisible(T)
    await head(right).locator(`[data-room-pane-move="${right}"]`).click()
    await orcaPage.locator(`[data-room-pane-move-to="${again}"]`).click()
    await expect.poll(() => groupOf(page), T).toBe(again)
    await expect(head(right).locator(`[data-room-view-current="${terminal}"]`)).toBeVisible(T)
    await head(again).locator(`[data-room-pane-close="${again}"]`).click()
    await expect(head(again)).toHaveCount(0, T)
    await expect.poll(() => groupOf(page), T).toBe(right)
    await expect(orcaPage.locator('[data-room-pane-close]')).toHaveCount(0)
  } finally {
    server.close()
  }
})
