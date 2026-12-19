import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dragRowTo, stubPathEnv } from './room-tree-e2e-setup'
import { agentTools, groupOf, startChat, T } from './room-two-chats-e2e-setup'
import { roomTabRow, selectedRoomTab } from './room-tabs-e2e'
import './chat-room-hook'

// Forca fork only (FOR-448, fleet/plans/simple-screens.md "Rules for agents"): what an agent opens
// is made in its own chat's room as an unselected tab, owned from the start. With chat A's room on
// screen and focus in its bottom pane, chat B's agent opens a page and a terminal: both go to chat
// B's room, which is not on screen, and nothing on screen changes. A fake `claude` answers.

test.use({ orcaAppExtraEnv: stubPathEnv })

/** What is on screen: the focused pane and the tab each pane shows. */
function screen(page: Page, wt: string): Promise<string> {
  return page.evaluate((id) => {
    const state = window.__store!.getState()
    const shown = (state.groupsByWorktree[id] ?? []).map((g) => `${g.id}=${g.activeTabId}`)
    return JSON.stringify({ focus: state.activeGroupIdByWorktree[id], shown: shown.sort() })
  }, wt)
}

function ownerOf(page: Page, wt: string, tabId: string) {
  return page.evaluate(({ wt, tabId }) => window.__forcaChatRooms?.ownerOf(wt, tabId) ?? null, {
    wt,
    tabId
  })
}

/** The tab's name in the tab list. */
function labelOf(page: Page, wt: string, tabId: string) {
  return page.evaluate(
    ({ wt, tabId }) =>
      window.__store!.getState().unifiedTabsByWorktree[wt]?.find((tab) => tab.id === tabId)
        ?.label ?? null,
    { wt, tabId }
  )
}

test("an agent's page and terminal go to its own room, unselected, and the screen stays", async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const wt = await waitForActiveWorktree(orcaPage)
  const { terminal, openPage, close } = await agentTools(electronApp, orcaPage, wt)
  try {
    // Chat A's room: a page above, and its terminal in a bottom pane.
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

    // Chat B starts (and comes on screen); then chat A comes back, focus in its bottom pane.
    const b = await startChat(orcaPage, wt, 'Write the release notes')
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
    await orcaPage.evaluate(
      ({ wt, tabId }) => window.__store!.getState().activateTab(tabId, { worktreeId: wt }),
      { wt, tabId: tests }
    )
    await expect
      .poll(
        () => orcaPage.evaluate((id) => window.__store!.getState().activeGroupIdByWorktree[id], wt),
        T
      )
      .toBe(bottom)
    const before = await screen(orcaPage, wt)

    // Chat B's agent opens a page and a terminal.
    const asB = { ORCA_AGENT_SESSION_ID: b }
    const notes = await openPage('changelog', asB)
    const shell = await terminal('release shell', asB)
    expect(shell).not.toBe('')
    for (const id of [notes, shell]) {
      // In chat B's room (the room's first right-side pane), owned by B's agent from the start.
      await expect.poll(() => groupOf(orcaPage, wt, id), T).toBe(top)
      expect(await ownerOf(orcaPage, wt, id)).toMatchObject({ chat: `session:${b}`, by: 'agent' })
    }
    // FOR-454: made in the background, the agent's terminal still keeps its --title.
    await expect.poll(() => labelOf(orcaPage, wt, shell), T).toBe('release shell')
    await expect.poll(() => labelOf(orcaPage, wt, tests), T).toBe('unit tests')
    // Nothing on screen changed: same focus, same tab in every pane, chat A still shown.
    await orcaPage.waitForTimeout(1_000)
    expect(await screen(orcaPage, wt)).toBe(before)
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await expect(shownChat('Write the release notes')).toHaveCount(0)

    // Showing chat B shows both in its room; each opens there.
    await row('Write the release notes').click()
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    for (const id of [notes, shell]) {
      const tab = orcaPage.locator(`[data-chat-room-tree-row="${id}"]`).first()
      await expect(tab).toBeVisible(T)
      if (id === shell) {
        await expect(tab).toContainText('release shell', T)
      }
      await tab.click()
      await expect(selectedRoomTab(roomTabRow(orcaPage), id)).toBeVisible(T)
    }
  } finally {
    close()
  }
})
