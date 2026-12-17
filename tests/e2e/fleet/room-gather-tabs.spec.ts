import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { makeChatRoom } from './chat-room-hook'
import { makeChat, openPage, pageTabId, roomPanes, servePages } from './chat-room-e2e-setup'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { createTerminalTabFromMenu } from '../terminal/layout/terminal-tab-menu'
import { enableNativeChatSetting } from '../agents/session-fixtures/native-chat-transcript-fixture'

// Forca fork only: a room's sidebar tree lists every open page its chat owns, wherever it sits.
// When the room comes on screen, a page of its own left in a pane outside the room moves into the
// room's right pane, so the room shows what its tree lists.

test('a room gathers its own page from a pane outside the room when it comes on screen', async ({
  electronApp,
  orcaPage
}) => {
  test.setTimeout(180_000)
  await waitForSessionReady(orcaPage)
  const hits = new Map<string, number>()
  const { server, base } = await servePages(hits)
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    await enableNativeChatSetting(orcaPage)
    const chatA = await makeChat(orcaPage, worktreeId, 'gather-a')
    await createTerminalTabFromMenu(orcaPage)
    const chatB = await makeChat(orcaPage, worktreeId, 'gather-b')
    await createTerminalTabFromMenu(orcaPage)
    const show = (tabId: string) =>
      orcaPage.evaluate(
        ({ worktreeId, tabId }) => window.__store?.getState().activateTab(tabId, { worktreeId }),
        { worktreeId, tabId }
      )
    const groupOf = (tabId: string) =>
      orcaPage.evaluate(
        ({ worktreeId, tabId }) =>
          window.__store
            ?.getState()
            .unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.id === tabId)?.groupId ?? '',
        { worktreeId, tabId }
      )

    // Room B opens two pages in its right pane. The second keeps that pane open once the first
    // leaves it, so the room needs no new layout when it comes back (only the gather brings it).
    await show(chatB.tabId)
    await makeChatRoom(orcaPage, chatB.key)
    await openPage(electronApp, worktreeId, chatB, `${base}/gather1`)
    await expect.poll(() => hits.get('/gather1') ?? 0).toBe(1)
    await expect.poll(() => pageTabId(orcaPage, worktreeId, 'Page GATHER1')).not.toBe('')
    const page = await pageTabId(orcaPage, worktreeId, 'Page GATHER1')
    await openPage(electronApp, worktreeId, chatB, `${base}/gather2`)
    await expect.poll(() => pageTabId(orcaPage, worktreeId, 'Page GATHER2')).not.toBe('')
    const stays = await pageTabId(orcaPage, worktreeId, 'Page GATHER2')
    const { left, right } = await roomPanes(orcaPage, worktreeId)
    await expect.poll(() => groupOf(page)).toBe(right)
    await expect.poll(() => groupOf(stays)).toBe(right)

    // Room A comes on screen; B's page then lands in the pane outside the rooms (the terminals').
    await show(chatA.tabId)
    await makeChatRoom(orcaPage, chatA.key)
    const outside = await orcaPage.evaluate(
      ({ worktreeId, rooms }) =>
        window.__store
          ?.getState()
          .unifiedTabsByWorktree[worktreeId]?.find(
            (tab) => tab.contentType === 'terminal' && !rooms.includes(tab.groupId)
          )?.groupId ?? '',
      { worktreeId, rooms: [left, right] }
    )
    expect(outside).not.toBe('')
    await orcaPage.evaluate(
      ({ page, outside }) => window.__store?.getState().dropUnifiedTab(page, { groupId: outside }),
      { page, outside }
    )
    await expect.poll(() => groupOf(page)).toBe(outside)
    expect(await groupOf(stays)).toBe(right)

    // Room B on screen again: its page is back in the room's right pane.
    await show(chatB.tabId)
    expect((await roomPanes(orcaPage, worktreeId)).right).toBe(right)
    await expect.poll(() => groupOf(page)).toBe(right)
    // Picked (as its row in the chat's tree does), the room shows it.
    await show(page)
    await expect(
      orcaPage.getByRole('combobox', { name: 'Search or enter URL' }).filter({ visible: true })
    ).toHaveValue(/\/gather1$/)
    expect(await groupOf(page)).toBe(right)
    await orcaPage.screenshot({ path: '/tmp/forca-room-gathered.png' })
  } finally {
    server.close()
  }
})
