import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { stubPathEnv } from './room-tree-e2e-setup'
import { agentTools, startChat, T } from './room-two-chats-e2e-setup'
import { roomTabRow, selectedRoomTab } from './room-tabs-e2e'

// Forca fork only (fleet/plans/rooms-simplify.md step 4, rule 7): clicking a tab anywhere shows it
// where it lives. A click on room B's row while room A is on screen brings room B. "Beside" on room
// B's tab, which one room on screen cannot show, is not refused silently: "This lives in …" offers
// "Move it here" and "Share with all rooms".
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

test.use({ orcaAppExtraEnv: stubPathEnv })

test("a room's tab shows in its room; Beside on another room's tab offers Move it here", async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const wt = await waitForActiveWorktree(orcaPage)
  const { openPage, close } = await agentTools(electronApp, orcaPage, wt)
  try {
    const a = await startChat(orcaPage, wt, 'Fix the checkout bug')
    const checkout = await openPage('checkout', { ORCA_AGENT_SESSION_ID: a })
    const b = await startChat(orcaPage, wt, 'Write the release notes')
    const notes = await openPage('changelog', { ORCA_AGENT_SESSION_ID: b })
    const treeA = orcaPage.locator(`[data-forca-space-chats] [data-chat-room-tree="session:${a}"]`)
    const treeB = orcaPage.locator(`[data-forca-space-chats] [data-chat-room-tree="session:${b}"]`)
    const shownChat = (text: string) =>
      orcaPage.locator('[data-native-chat-root="true"]:visible').filter({ hasText: text })
    const showChat = (text: string) =>
      orcaPage
        .locator('[data-forca-space-chat]')
        .filter({ hasText: text })
        .first()
        .getByText(text, { exact: true })
        .first()
        .click()
    const rowOf = (tree: typeof treeA, tabId: string) =>
      tree.locator(`[data-chat-room-tree-row="${tabId}"]`).first()

    // Room A on screen; a click on room B's row brings room B, with that tab selected.
    await showChat('Fix the checkout bug')
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await rowOf(treeB, notes).click()
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    await expect(selectedRoomTab(roomTabRow(orcaPage), notes)).toBeVisible(T)

    // Room A on screen; ⌥-click (Beside) on room B's tab. Room A stays; a toast says where it lives.
    await showChat('Fix the checkout bug')
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await rowOf(treeB, notes).click({ modifiers: ['Alt'] })
    await expect(orcaPage.getByText(/^This lives in /)).toBeVisible(T)
    await expect(
      orcaPage.getByRole('button', { name: 'Share with all rooms', exact: true })
    ).toBeVisible()
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1)

    // "Move it here": the tab joins room A and shows there.
    await orcaPage.getByRole('button', { name: 'Move it here', exact: true }).click()
    await expect(rowOf(treeA, notes)).toBeVisible(T)
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await expect(selectedRoomTab(roomTabRow(orcaPage), notes)).toBeVisible(T)

    // Room B on screen; Beside on room A's tab, then "Share with all rooms": it shows in room B.
    await showChat('Write the release notes')
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    await rowOf(treeA, checkout).click({ modifiers: ['Alt'] })
    // The last toast is the new one; the one before may still be fading out.
    await orcaPage.getByRole('button', { name: 'Share with all rooms', exact: true }).last().click()
    await expect(
      treeB.locator(`[data-room-shared-group] [data-chat-room-tree-row="${checkout}"]`)
    ).toBeVisible(T)
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    await expect(selectedRoomTab(roomTabRow(orcaPage), checkout)).toBeVisible(T)
  } finally {
    close()
  }
})
