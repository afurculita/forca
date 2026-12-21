import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { stubPathEnv } from './room-tree-e2e-setup'
import { agentTools, groupOf, startChat, T } from './room-two-chats-e2e-setup'
import { makeChatRoom } from './chat-room-hook'
import { roomTab, roomTabRow, selectedRoomTab } from './room-tabs-e2e'

// Forca fork only (fleet/plans/simple-screens.md, build step 3): each room keeps its own screen.
// A tab dragged onto a side of the room's right side makes a new part with its own tab row, up to
// three. A tab dragged onto another part's row moves there. "Put back" joins a part with the one
// before it. Switching chats, or clicking a chat's row, brings each room back as it was left, and
// the sidebar lights one row per part.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

test.use({ orcaAppExtraEnv: stubPathEnv })

/** Drags a room tab with the mouse and lets go at a point. */
async function dragTabTo(
  page: Page,
  tab: Locator,
  point: () => Promise<{ x: number; y: number }>
): Promise<void> {
  const a = await tab.boundingBox()
  if (!a) {
    throw new Error('Tab is not laid out')
  }
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  try {
    await page.mouse.move(a.x + a.width / 2 + 12, a.y + a.height / 2 + 12, { steps: 6 })
    const b = await point()
    await page.mouse.move(b.x, b.y, { steps: 25 })
    // One more small move, so the drag sees where it ends.
    await page.mouse.move(b.x + 1, b.y + 1, { steps: 2 })
  } finally {
    await page.mouse.up()
  }
}

/** A point near the bottom side of a pane's body: dropping there makes a new part below it. */
function bottomSideOf(page: Page, groupId: string): () => Promise<{ x: number; y: number }> {
  return async () => {
    const box = await page.locator(`[data-tab-group-body-id="${groupId}"]`).first().boundingBox()
    if (!box) {
      throw new Error('Pane body is not laid out')
    }
    return { x: box.x + box.width / 2, y: box.y + box.height * 0.92 }
  }
}

/** The middle of a tab: dropping there moves the dragged tab into that tab's row. */
function middleOf(tab: Locator): () => Promise<{ x: number; y: number }> {
  return async () => {
    const box = await tab.boundingBox()
    if (!box) {
      throw new Error('Tab is not laid out')
    }
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
}

test('a room keeps up to three parts, and brings them back when you return', async ({
  electronApp,
  orcaPage
}) => {
  // Why: two chats start in the real app, and each drag waits for main to move the tab.
  test.setTimeout(180_000)
  await waitForSessionReady(orcaPage)
  const wt = await waitForActiveWorktree(orcaPage)
  const { terminal, close } = await agentTools(electronApp, orcaPage, wt)
  try {
    // Chat A and five terminals its agent opens: all land in the first part.
    const a = await startChat(orcaPage, wt, 'Fix the checkout bug')
    // Terminals alone do not make a room (a page or the room switch does), so the test turns it on.
    await makeChatRoom(orcaPage, `session:${a}`)
    const asA = { ORCA_AGENT_SESSION_ID: a }
    const [t1, t2, t3, t4, t5] = [
      await terminal('one', asA),
      await terminal('two', asA),
      await terminal('three', asA),
      await terminal('four', asA),
      await terminal('five', asA)
    ]
    const tree = orcaPage.locator(`[data-chat-room-tree="session:${a}"]`).first()
    const treeRow = (id: string) => tree.locator(`[data-chat-room-tree-row="${id}"]`)
    // An agent's tabs arrive unselected; opening one lays the room out (simple-screens.md step 2).
    await treeRow(t1).click()
    const parts = roomTabRow(orcaPage)
    await expect(parts).toHaveCount(1, T)
    const top = (await parts.first().getAttribute('data-tab-group-strip-id')) ?? ''
    for (const id of [t1, t2, t3, t4, t5]) {
      await expect.poll(() => groupOf(orcaPage, wt, id), T).toBe(top)
    }
    const row = (groupId: string) => roomTabRow(orcaPage, groupId)
    const litRows = tree.locator('[data-chat-room-tree-row][aria-current="true"]')

    // Two dragged onto the bottom side of the first part: a second part, with its own tab row.
    await roomTab(row(top), t1).click()
    await dragTabTo(orcaPage, roomTab(row(top), t2), bottomSideOf(orcaPage, top))
    await expect(parts).toHaveCount(2, T)
    await expect.poll(() => groupOf(orcaPage, wt, t2), T).not.toBe(top)
    const second = await groupOf(orcaPage, wt, t2)
    await expect(selectedRoomTab(row(second), t2)).toBeVisible(T)

    // Three dragged onto the bottom side of the second part: a third part.
    await dragTabTo(orcaPage, roomTab(row(top), t3), bottomSideOf(orcaPage, second))
    await expect(parts).toHaveCount(3, T)
    await expect.poll(() => groupOf(orcaPage, wt, t3), T).not.toBe(top)
    const third = await groupOf(orcaPage, wt, t3)
    expect(third).not.toBe(second)

    // No fourth part: four dropped on the third part's side joins that part instead, and a
    // toast says why (rooms-simplify.md step 7: a blocked action says why).
    await dragTabTo(orcaPage, roomTab(row(top), t4), bottomSideOf(orcaPage, third))
    await expect.poll(() => groupOf(orcaPage, wt, t4), T).toBe(third)
    await expect(parts).toHaveCount(3)
    await expect(orcaPage.getByText('A room shows up to three parts')).toBeVisible(T)

    // Four dragged onto the second part's tab row moves there.
    await dragTabTo(orcaPage, roomTab(row(third), t4), middleOf(roomTab(row(second), t2)))
    await expect.poll(() => groupOf(orcaPage, wt, t4), T).toBe(second)
    await expect(roomTab(row(second), t4)).toBeVisible(T)

    // The sidebar groups the rows by part, and lights one row per part. Each break after the
    // first part is labeled in plain words, so its rows still read as the chat's (FOR-464).
    await expect(tree.locator('[data-chat-room-tree-pane]')).toHaveCount(3, T)
    await expect(litRows).toHaveCount(3, T)
    await expect(tree.locator('[data-chat-room-part-break]')).toHaveCount(2)
    await expect(
      tree.locator('[data-chat-room-tree-pane="0"] [data-chat-room-part-break]')
    ).toHaveCount(0)
    await expect(
      tree.locator('[data-chat-room-tree-pane="1"] [data-chat-room-part-break="2"]')
    ).toHaveText('Part 2')
    await expect(
      tree.locator('[data-chat-room-tree-pane="2"] [data-chat-room-part-break="3"]')
    ).toHaveText('Part 3')

    // "Put back" on the third part: its tabs join the second part, and the third part goes.
    await row(third).locator(`[data-room-put-back="${third}"]`).click()
    await expect.poll(() => groupOf(orcaPage, wt, t3), T).toBe(second)
    await expect(row(third)).toHaveCount(0, T)
    await expect(parts).toHaveCount(2, T)
    await expect(tree.locator('[data-chat-room-tree-pane]')).toHaveCount(2, T)
    await expect(tree.locator('[data-chat-room-part-break]')).toHaveCount(1)

    // Pick a tab in each part: one (not the last) above, four below.
    await roomTab(row(top), t1).click()
    await roomTab(row(second), t4).click()
    await expect(selectedRoomTab(row(top), t1)).toBeVisible(T)
    await expect(selectedRoomTab(row(second), t4)).toBeVisible(T)
    await expect(litRows).toHaveCount(2, T)
    await expect(treeRow(t1)).toHaveAttribute('aria-current', 'true')
    await expect(treeRow(t4)).toHaveAttribute('aria-current', 'true')
    await orcaPage.screenshot({ path: '/tmp/forca-room-parts-a.png' })

    // Chat B comes on screen: chat A's second part is not part of it.
    const b = await startChat(orcaPage, wt, 'Write the release notes')
    // Terminals alone do not make a room (a page or the room switch does), so the test turns it on.
    await makeChatRoom(orcaPage, `session:${b}`)
    expect(b).not.toBe(a)
    const notes = await terminal('notes', { ORCA_AGENT_SESSION_ID: b })
    await expect.poll(() => groupOf(orcaPage, wt, notes), T).toBe(top)
    await expect(row(second)).toHaveCount(0, T)
    await expect(parts).toHaveCount(1, T)

    // Clicking chat A's row brings its room back as it was left: both parts, the same tabs.
    const chatRow = (text: string) =>
      orcaPage
        .locator('[data-forca-space-chat]')
        .filter({ hasText: text })
        .first()
        .getByText(text, { exact: true })
        .first()
    const shownChat = (text: string) =>
      orcaPage.locator('[data-native-chat-root="true"]:visible').filter({ hasText: text })
    await chatRow('Fix the checkout bug').click()
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await expect(parts).toHaveCount(2, T)
    await expect(selectedRoomTab(row(top), t1)).toBeVisible(T)
    await expect(selectedRoomTab(row(second), t4)).toBeVisible(T)
    await expect(litRows).toHaveCount(2, T)
    await expect(treeRow(t1)).toHaveAttribute('aria-current', 'true')
    await expect(treeRow(t4)).toHaveAttribute('aria-current', 'true')
    for (const id of [t2, t3, t4]) {
      expect(await groupOf(orcaPage, wt, id)).toBe(second)
    }
    expect(await groupOf(orcaPage, wt, t5)).toBe(top)

    // Back and forth by the chat rows: chat B shows one part, chat A its two again.
    await chatRow('Write the release notes').click()
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    await expect(parts).toHaveCount(1, T)
    await chatRow('Fix the checkout bug').click()
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await expect(parts).toHaveCount(2, T)
    await expect(selectedRoomTab(row(top), t1)).toBeVisible(T)
    await expect(selectedRoomTab(row(second), t4)).toBeVisible(T)

    // A row of chat A's second part, clicked while chat B is on screen, brings chat A and picks
    // that tab in its part.
    await chatRow('Write the release notes').click()
    await expect(parts).toHaveCount(1, T)
    await treeRow(t2).click()
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await expect(selectedRoomTab(row(second), t2)).toBeVisible(T)
    await expect(selectedRoomTab(row(top), t1)).toBeVisible(T)
    await orcaPage.screenshot({ path: '/tmp/forca-room-parts-back.png' })
  } finally {
    close()
  }
})
