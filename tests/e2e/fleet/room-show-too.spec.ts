import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { stubPathEnv } from './room-tree-e2e-setup'
import { agentTools, groupOf, startChat, T } from './room-two-chats-e2e-setup'
import { makeChatRoom } from './chat-room-hook'
import { roomTab, roomTabRow, selectedRoomTab } from './room-tabs-e2e'

// Forca fork only (fleet/plans/simple-screens.md, "Inside a room"): "Show too" in a room row's
// menu, or ⌥-click on the row, gives that tab its own new part at the end of the right side, as
// dragging it onto that side does. Up to three parts: then the item is disabled with the reason,
// and ⌥-click is a plain click. On a room that is not on screen, it brings the room up first.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

test.use({ orcaAppExtraEnv: stubPathEnv })

test('"Show too" and ⌥-click give a room tab its own part, up to three', async ({
  electronApp,
  orcaPage
}) => {
  // Why: two chats start in the real app, and each new part waits for main to move the tab.
  test.setTimeout(180_000)
  await waitForSessionReady(orcaPage)
  const wt = await waitForActiveWorktree(orcaPage)
  const { terminal, close } = await agentTools(electronApp, orcaPage, wt)
  try {
    // Chat A and four terminals its agent opens: all land in the first part.
    const a = await startChat(orcaPage, wt, 'Fix the checkout bug')
    // Terminals alone do not make a room (a page or the room switch does), so the test turns it on.
    await makeChatRoom(orcaPage, `session:${a}`)
    const asA = { ORCA_AGENT_SESSION_ID: a }
    const [t1, t2, t3, t4] = [
      await terminal('one', asA),
      await terminal('two', asA),
      await terminal('three', asA),
      await terminal('four', asA)
    ]
    const tree = orcaPage.locator(`[data-chat-room-tree="session:${a}"]`).first()
    const treeRow = (id: string) => tree.locator(`[data-chat-room-tree-row="${id}"]`)
    // An agent's tabs arrive unselected; opening one lays the room out (simple-screens.md step 2).
    await treeRow(t1).click()
    const parts = roomTabRow(orcaPage)
    await expect(parts).toHaveCount(1, T)
    const top = (await parts.first().getAttribute('data-tab-group-strip-id')) ?? ''
    for (const id of [t1, t2, t3, t4]) {
      await expect.poll(() => groupOf(orcaPage, wt, id), T).toBe(top)
    }
    const row = (groupId: string) => roomTabRow(orcaPage, groupId)
    const showToo = (id: string) => orcaPage.locator(`[data-room-show-too="${id}"]`)
    const openMenu = async (id: string) => {
      await treeRow(id).click({ button: 'right' })
      await expect(showToo(id)).toBeVisible(T)
    }
    await roomTab(row(top), t1).click()
    await expect(selectedRoomTab(row(top), t1)).toBeVisible(T)

    // "Show too" on two: a second part with two selected in it; one stays selected above.
    await openMenu(t2)
    await showToo(t2).click()
    await expect(parts).toHaveCount(2, T)
    await expect.poll(() => groupOf(orcaPage, wt, t2), T).not.toBe(top)
    const second = await groupOf(orcaPage, wt, t2)
    await expect(selectedRoomTab(row(second), t2)).toBeVisible(T)
    await expect(selectedRoomTab(row(top), t1)).toBeVisible(T)
    // Two is alone in its part now: "Show too" is there but does nothing.
    await openMenu(t2)
    await expect(showToo(t2)).toHaveAttribute('aria-disabled', 'true')
    await orcaPage.keyboard.press('Escape')
    await expect(showToo(t2)).toHaveCount(0, T)

    // ⌥-click on three's row: a third part, at the end, with three selected in it.
    await treeRow(t3).click({ modifiers: ['Alt'] })
    await expect(parts).toHaveCount(3, T)
    await expect.poll(() => groupOf(orcaPage, wt, t3), T).not.toBe(top)
    const third = await groupOf(orcaPage, wt, t3)
    expect(third).not.toBe(second)
    await expect(selectedRoomTab(row(third), t3)).toBeVisible(T)
    await expect(selectedRoomTab(row(second), t2)).toBeVisible(T)
    const parts3 = await parts.evaluateAll((rows) =>
      rows.map((entry) => entry.getAttribute('data-tab-group-strip-id'))
    )
    expect(parts3.at(-1)).toBe(third)

    // At three parts: "Show too" is disabled and says why; ⌥-click shows the tab where it is,
    // and a toast says why it got no part (rooms-simplify.md step 7).
    await openMenu(t4)
    await expect(showToo(t4)).toHaveAttribute('aria-disabled', 'true')
    await expect(showToo(t4)).toContainText('A room shows up to three parts')
    await orcaPage.keyboard.press('Escape')
    await expect(showToo(t4)).toHaveCount(0, T)
    await treeRow(t4).click({ modifiers: ['Alt'] })
    await expect(selectedRoomTab(row(top), t4)).toBeVisible(T)
    await expect(
      orcaPage.locator('[data-sonner-toast]').filter({ hasText: 'A room shows up to three parts' })
    ).toBeVisible(T)
    await expect(parts).toHaveCount(3)
    expect(await groupOf(orcaPage, wt, t4)).toBe(top)

    // Put the third part back, so there is room for one more.
    await row(third).locator(`[data-room-put-back="${third}"]`).click()
    await expect(parts).toHaveCount(2, T)
    await expect.poll(() => groupOf(orcaPage, wt, t3), T).toBe(second)

    // Chat B comes on screen: chat A's second part is not part of it.
    const b = await startChat(orcaPage, wt, 'Write the release notes')
    // Terminals alone do not make a room (a page or the room switch does), so the test turns it on.
    await makeChatRoom(orcaPage, `session:${b}`)
    const notes = await terminal('notes', { ORCA_AGENT_SESSION_ID: b })
    await expect.poll(() => groupOf(orcaPage, wt, notes), T).toBe(top)
    await expect(row(second)).toHaveCount(0, T)
    await expect(parts).toHaveCount(1, T)

    // "Show too" on chat A's four, while chat B is on screen: chat A comes back, and four gets
    // a new part at the end, selected there. The other parts keep their tabs.
    await openMenu(t4)
    await showToo(t4).click()
    await expect(
      orcaPage
        .locator('[data-native-chat-root="true"]:visible')
        .filter({ hasText: 'Fix the checkout bug' })
    ).toHaveCount(1, T)
    await expect(parts).toHaveCount(3, T)
    await expect.poll(() => groupOf(orcaPage, wt, t4), T).not.toBe(top)
    const fourth = await groupOf(orcaPage, wt, t4)
    expect([top, second]).not.toContain(fourth)
    await expect(selectedRoomTab(row(fourth), t4)).toBeVisible(T)
    await expect(selectedRoomTab(row(top), t1)).toBeVisible(T)
    expect(await groupOf(orcaPage, wt, t2)).toBe(second)
    expect(await groupOf(orcaPage, wt, t3)).toBe(second)
    await orcaPage.screenshot({ path: '/tmp/forca-room-show-too.png' })
  } finally {
    close()
  }
})
