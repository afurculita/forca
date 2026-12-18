import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dragRowTo, stubPathEnv } from './room-tree-e2e-setup'
import { agentTools, groupOf, startChat, T } from './room-two-chats-e2e-setup'
import { roomTabRow, selectedRoomTab } from './room-tabs-e2e'

// Forca fork only: a busy workspace with two chats, found in a blind study (2026-12-18). A room
// split down keeps filling the window; a second chat started while focus sits in the first
// chat's bottom pane comes on screen instead of hiding there; a page the second chat's agent
// opens never sits in the first chat's room; the person's own panes show pane heads, not strips.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

test.use({ orcaAppExtraEnv: stubPathEnv })

test('two chats in one workspace: each comes on screen, and neither hides in the other', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const wt = await waitForActiveWorktree(orcaPage)
  const { terminal, openPage, close } = await agentTools(electronApp, orcaPage, wt)
  try {
    // The person's own terminal, open before any chat.
    const own = await orcaPage.evaluate(
      (id) =>
        window
          .__store!.getState()
          .unifiedTabsByWorktree[id]?.find((t) => t.contentType === 'terminal')?.id ?? '',
      wt
    )
    expect(own).not.toBe('')
    const strips = orcaPage.locator(
      '[data-tab-group-strip-id]:not([data-pane-head]):not(:has([data-room-strip-buttons])):visible'
    )
    const ownHeads = orcaPage.locator(`[data-pane-head][data-worktree-id="${wt}"]:visible`)

    // Chat A: a terminal and a page, then its room splits down and the terminal moves there.
    const a = await startChat(orcaPage, wt, 'Fix the checkout bug')
    const asA = { ORCA_AGENT_SESSION_ID: a }
    const tests = await terminal('unit tests', asA)
    const checkout = await openPage('checkout', asA)
    await orcaPage.evaluate(
      ({ wt, tabId }) => window.__store!.getState().activateTab(tabId, { worktreeId: wt }),
      { wt, tabId: checkout }
    )
    await expect(selectedRoomTab(roomTabRow(orcaPage), checkout)).toBeVisible(T)
    const top = await groupOf(orcaPage, wt, checkout)
    const bottom = await orcaPage.evaluate(
      ({ wt, g }) => window.__store!.getState().createEmptySplitGroup(wt, g, 'down') ?? '',
      { wt, g: top }
    )
    await expect(async () => {
      try {
        await dragRowTo(
          orcaPage,
          orcaPage.locator(`[data-chat-room-tree-row="${tests}"]`).first(),
          orcaPage.locator(`[data-room-pane-drop="${bottom}"]`)
        )
      } finally {
        await orcaPage.mouse.up()
      }
      expect(await groupOf(orcaPage, wt, tests)).toBe(bottom)
    }).toPass(T)
    await expect.poll(() => groupOf(orcaPage, wt, tests), T).toBe(bottom)
    // The move focused the bottom pane: the room still fills the window.
    await expect(roomTabRow(orcaPage, bottom)).toBeVisible(T)
    await expect(ownHeads).toHaveCount(0)
    await expect(strips).toHaveCount(0)

    // Chat B, started while focus sits in chat A's bottom pane, comes on screen (startChat checks).
    const b = await startChat(orcaPage, wt, 'Write the release notes')
    const chatTab = (session: string) =>
      orcaPage.evaluate(
        ({ wt, session }) =>
          window.__store!.getState().unifiedTabsByWorktree[wt]?.find((t) => t.entityId === session)
            ?.id ?? '',
        { wt, session }
      )
    const bTab = await chatTab(b)
    expect([top, bottom]).not.toContain(await groupOf(orcaPage, wt, bTab))

    // Chat B's agent opens a page: it is made in chat B's room, at the end of the room's first
    // right-side pane (FOR-448), never in chat A's bottom part.
    const notes = await openPage('changelog', { ORCA_AGENT_SESSION_ID: b })
    await expect.poll(() => groupOf(orcaPage, wt, notes), T).toBe(top)

    // Clicking each chat's row shows that chat.
    const row = (text: string) =>
      orcaPage
        .locator('[data-forca-space-chat]')
        .filter({ hasText: text })
        .first()
        .getByText(text, { exact: true })
        .first()
    const shownChat = (text: string) =>
      orcaPage.locator('[data-native-chat-root="true"]:visible').filter({ hasText: text })
    await row('Fix the checkout bug').click()
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await row('Write the release notes').click()
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    expect([top, bottom]).not.toContain(await groupOf(orcaPage, wt, bTab))

    // A chat's page clicked in the tree, while the other chat is on screen, brings its chat too.
    await row('Fix the checkout bug').click()
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await orcaPage.locator(`[data-chat-room-tree-row="${notes}"]`).first().click()
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    await expect(selectedRoomTab(roomTabRow(orcaPage), notes)).toBeVisible(T)

    // The person's own tab: their panes show pane heads, never upstream's strips.
    await orcaPage.locator(`[data-forca-workspace-open-tab="${own}"]`).click()
    await expect(ownHeads.first()).toBeVisible(T)
    await expect(strips).toHaveCount(0)
  } finally {
    close()
  }
})
