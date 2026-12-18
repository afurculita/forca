import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dragRowTo, stubPathEnv } from './room-tree-e2e-setup'
import { agentTools, groupOf, startChat, T } from './room-two-chats-e2e-setup'
import { roomTab, roomTabRow, selectedRoomTab } from './room-tabs-e2e'
import './chat-room-hook'

// Forca fork only (FOR-450, fleet/plans/simple-screens.md "Moving things into and out of a
// room"): the person moves one of their own things into a chat's room by dragging its Tabs row
// onto the chat's row, or with "Move to chat…". They take it out again by dragging its row under
// the chat to Tabs, or with "Move out of room". In: its row sits under the chat and it is a tab
// at the end of the room's right side. Out: its row is back in Tabs, it is theirs, and it leaves
// the room's panes for their own pane. A fake `claude` (claude-prompts-stub.cjs) answers.

test.use({ orcaAppExtraEnv: stubPathEnv })

function ownerOf(page: Page, wt: string, tabId: string): Promise<string | null> {
  return page.evaluate(
    ({ wt, tabId }) => window.__forcaChatRooms?.ownerOf(wt, tabId)?.chat ?? null,
    { wt, tabId }
  )
}

/** Drags a row and retries, as a native drag in the test window sometimes does not start. */
async function dragUntil(
  page: Page,
  from: () => Locator,
  to: Locator,
  done: () => Promise<boolean>
): Promise<void> {
  await expect(async () => {
    try {
      await dragRowTo(page, from(), to)
    } finally {
      await page.mouse.up()
    }
    expect(await done()).toBe(true)
  }).toPass(T)
}

test('things move into and out of a room from the sidebar', async ({ electronApp, orcaPage }) => {
  await waitForSessionReady(orcaPage)
  const wt = await waitForActiveWorktree(orcaPage)
  const { terminal, openPage, close } = await agentTools(electronApp, orcaPage, wt)
  try {
    // The person's own terminals, open before any chat: "scratch" is the one that moves, the
    // other keeps the person's own pane in place.
    const scratch = await terminal('scratch', {})
    expect(scratch).not.toBe('')
    const tabsRow = orcaPage.locator(`[data-forca-workspace-open-tab="${scratch}"]`)
    await expect(tabsRow).toBeVisible(T)

    // Chat A's room, on screen with a page of its own.
    const a = await startChat(orcaPage, wt, 'Fix the checkout bug')
    const key = `session:${a}`
    const checkout = await openPage('checkout', { ORCA_AGENT_SESSION_ID: a })
    await orcaPage.evaluate(
      ({ wt, tabId }) => window.__store!.getState().activateTab(tabId, { worktreeId: wt }),
      { wt, tabId: checkout }
    )
    const strip = roomTabRow(orcaPage)
    await expect(selectedRoomTab(strip, checkout)).toBeVisible(T)
    const right = await groupOf(orcaPage, wt, checkout)
    const chatPane = await orcaPage.evaluate(
      ({ wt, session }) =>
        window.__store!.getState().unifiedTabsByWorktree[wt]?.find((t) => t.entityId === session)
          ?.groupId ?? '',
      { wt, session: a }
    )
    const roomPanes = [chatPane, right]
    expect(roomPanes).not.toContain(await groupOf(orcaPage, wt, scratch))

    const chatRow = orcaPage.locator(`[data-room-move-in="${key}"]`).first()
    const treeRow = orcaPage
      .locator(`[data-chat-room-tree="${key}"] [data-chat-room-tree-row="${scratch}"]`)
      .first()

    const expectInRoom = async (): Promise<void> => {
      await expect.poll(() => ownerOf(orcaPage, wt, scratch), T).toBe(key)
      await expect(treeRow).toBeVisible(T)
      await expect(tabsRow).toHaveCount(0, T)
      // A tab at the end of the room's right side, in the room's tab row.
      await expect.poll(() => groupOf(orcaPage, wt, scratch), T).toBe(right)
      await expect(roomTab(strip, scratch)).toBeVisible(T)
    }
    const expectOut = async (): Promise<void> => {
      await expect.poll(() => ownerOf(orcaPage, wt, scratch), T).toBeNull()
      await expect(treeRow).toHaveCount(0, T)
      await expect(tabsRow).toBeVisible(T)
      // Out of the room's panes, into the person's own.
      await expect
        .poll(async () => roomPanes.includes(await groupOf(orcaPage, wt, scratch)), T)
        .toBe(false)
      await expect(roomTab(strip, scratch)).toHaveCount(0, T)
    }

    // 1. Drag the Tabs row onto the chat's row: it joins the room.
    await dragUntil(
      orcaPage,
      () => tabsRow,
      chatRow,
      async () => (await ownerOf(orcaPage, wt, scratch)) === key
    )
    await expectInRoom()
    await orcaPage.screenshot({ path: '/tmp/forca-room-move-in.png' })

    // 2. "Move out of room" on the row's menu: it is the person's again.
    await treeRow.click({ button: 'right' })
    await orcaPage.getByRole('menuitem', { name: 'Move out of room' }).click()
    await expectOut()

    // 3. "Move to chat…" on the Tabs row's menu, then the chat: it joins the room again.
    await tabsRow.click({ button: 'right' })
    await orcaPage.locator('[data-room-move-to-chat-menu]').click()
    await orcaPage.locator(`[data-room-move-to-chat="${key}"]`).click()
    await expectInRoom()

    // 4. Drag the row under the chat to Tabs: it leaves the room.
    await dragUntil(
      orcaPage,
      () => treeRow,
      orcaPage.locator('[data-room-move-out-drop]').first(),
      async () => (await ownerOf(orcaPage, wt, scratch)) === null
    )
    await expectOut()
    await orcaPage.screenshot({ path: '/tmp/forca-room-move-out.png' })
  } finally {
    close()
  }
})
