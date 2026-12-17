import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { makeChatRoom } from './chat-room-hook'
import { makeChat, openPage, pageTabId, roomPanes, servePages } from './chat-room-e2e-setup'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { createTerminalTabFromMenu } from '../terminal/layout/terminal-tab-menu'
import { enableNativeChatSetting } from '../agents/session-fixtures/native-chat-transcript-fixture'

// Forca fork only: a page no open chat owns lists under Pages, not under any chat, so no room shows
// it beside its chat. Picked from Pages, it fills the room's space alone; the chat brings the room
// back.

test('a page no chat owns stays out of a room until picked, then shows alone', async ({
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
    const chatA = await makeChat(orcaPage, worktreeId, 'loose-a')
    await createTerminalTabFromMenu(orcaPage)
    const chatB = await makeChat(orcaPage, worktreeId, 'loose-b')
    const show = (tabId: string) =>
      orcaPage.evaluate(
        ({ worktreeId, tabId }) => window.__store?.getState().activateTab(tabId, { worktreeId }),
        { worktreeId, tabId }
      )

    // Room B opens a page in the room's right pane; then chat B closes, so nobody owns the page.
    await show(chatB.tabId)
    await makeChatRoom(orcaPage, chatB.key)
    await openPage(electronApp, worktreeId, chatB, `${base}/loose1`)
    await expect.poll(() => hits.get('/loose1') ?? 0).toBe(1)
    const { left, right } = await roomPanes(orcaPage, worktreeId)
    await expect.poll(() => pageTabId(orcaPage, worktreeId, 'Page LOOSE1')).not.toBe('')
    const loose = await pageTabId(orcaPage, worktreeId, 'Page LOOSE1')
    await show(chatA.tabId)
    await makeChatRoom(orcaPage, chatA.key)
    await orcaPage.evaluate((id) => window.__store?.getState().closeUnifiedTab(id), chatB.tabId)

    // Room A has nothing of its own: its side says so, and the page is not under the chat.
    const empty = orcaPage.locator('[data-chat-room-cover="empty"]')
    const chatPane = orcaPage.locator(`[data-tab-group-body-id="${left}"]`)
    await expect(empty).toBeVisible()
    await expect(
      orcaPage.locator(`[data-chat-room-tree="${chatA.key}"] [data-tab-id="${loose}"]`)
    ).toHaveCount(0)

    // Picked (as the Pages row does), the page fills the room's space alone.
    await show(loose)
    await expect(orcaPage.locator('[data-room-view-fill="on"]')).toBeVisible()
    await expect(empty).toHaveCount(0)
    await expect(chatPane).toHaveCount(0)
    await expect(orcaPage.locator(`[data-tab-group-body-id="${right}"]`)).toBeVisible()
    await orcaPage.screenshot({ path: '/tmp/forca-loose-page-alone.png' })

    // A link it opens in a new tab sits under it in Pages; room A's chat does not take it.
    await electronApp.evaluate(async ({ webContents }, url) => {
      const guest = webContents.getAllWebContents().find((entry) => entry.getURL() === url)
      await guest?.executeJavaScript(
        `const a = document.createElement('a'); a.href = '/loose2'; a.target = '_blank';
         document.body.append(a); a.click()`,
        true
      )
    }, `${base}/loose1`)
    await expect.poll(() => pageTabId(orcaPage, worktreeId, 'Page LOOSE2')).not.toBe('')
    const opened = await pageTabId(orcaPage, worktreeId, 'Page LOOSE2')
    await expect
      .poll(() =>
        orcaPage.evaluate(
          ({ worktreeId, opened }) => {
            const owners = JSON.parse(localStorage.getItem('forca.chatRooms.tabOwners.v1') ?? '{}')
            const raw = localStorage.getItem('forca.chatRooms.looseParents.v1')
            const loose = raw?.startsWith('{') ? JSON.parse(raw) : {}
            return {
              owner: owners[worktreeId]?.links?.[opened]?.chat ?? null,
              from: loose[worktreeId]?.[opened]?.from ?? null
            }
          },
          { worktreeId, opened }
        )
      )
      .toEqual({ owner: null, from: loose })
    await orcaPage.evaluate((id) => window.__store?.getState().closeUnifiedTab(id), opened)
    await show(loose)

    // Back to the chat: the room again, with its own (empty) side.
    await show(chatA.tabId)
    await expect(chatPane).toBeVisible()
    await expect(empty).toBeVisible()
    await expect(orcaPage.locator('[data-room-view-fill="on"]')).toHaveCount(0)

    // "Show the chat again" on the page does the same.
    await show(loose)
    await expect(orcaPage.locator('[data-room-view-fill="on"]')).toBeVisible()
    await orcaPage.locator('[data-room-view-fill="on"]').click()
    await expect(chatPane).toBeVisible()
    await expect(empty).toBeVisible()
    await orcaPage.screenshot({ path: '/tmp/forca-loose-page-room.png' })
  } finally {
    server.close()
  }
})
