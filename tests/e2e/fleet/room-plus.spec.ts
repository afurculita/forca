import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dragRowTo, stubPathEnv } from './room-tree-e2e-setup'
import { agentTools, groupOf, startChat, T } from './room-two-chats-e2e-setup'
import { roomTabRow, selectedRoomTab } from './room-tabs-e2e'

// Forca fork only (fleet/plans/rooms-simplify.md step 2, journeys 1 to 3): every room "+" passes
// its room and part, so a new tab opens there and is shown, even right after another room was on
// screen. An emulator that is already open is shown where it lives, never taken; asked from
// another room, a toast offers "Move it here".
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

test.use({ orcaAppExtraEnv: stubPathEnv })

function tabIds(page: Page, wt: string, kind: string): Promise<string[]> {
  return page.evaluate(
    ({ wt, kind }) =>
      (window.__store!.getState().unifiedTabsByWorktree[wt] ?? [])
        .filter((t) => t.contentType === kind)
        .map((t) => t.id),
    { wt, kind }
  )
}

/** Runs `act`, then waits for one new tab of `kind` and returns its id. */
async function newTab(page: Page, wt: string, kind: string, act: () => Promise<void>) {
  const before = await tabIds(page, wt, kind)
  await act()
  let id = ''
  await expect
    .poll(
      async () => (id = (await tabIds(page, wt, kind)).find((t) => !before.includes(t)) ?? ''),
      T
    )
    .not.toBe('')
  return id
}

/**
 * A room "+" opens the sidebar Start box aimed at its room and part (a tab row's "+" shows the
 * same choices in a menu under itself); `item` is one of its new-tab buttons.
 */
async function pick(page: Page, plus: Locator, item: string): Promise<void> {
  await plus.hover()
  await plus.click()
  await page
    .locator('[data-testid="start-box-list"] [data-testid="start-box-kinds"], [role="menu"]')
    .getByRole('button', { name: item, exact: true })
    .first()
    .click()
}

test('a room "+" opens in its room and part, and an open emulator is shown where it lives', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const wt = await waitForActiveWorktree(orcaPage)
  const { terminal, openPage, close } = await agentTools(electronApp, orcaPage, wt)
  try {
    // Room A: a page, and a terminal in its Part 2.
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

    // Room B: a page. It comes on screen.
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
    await showChat('Write the release notes')
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)

    // Journeys 1 and 2: room B on screen, "+" on room A's Part 2 row → New page. Room A comes on
    // screen and the page opens in Part 2, as room A's, selected there.
    const partPage = await newTab(orcaPage, wt, 'browser', () =>
      pick(orcaPage, treeA.locator(`[data-chat-room-tree-add="${tests}"]`), 'New Browser Tab')
    )
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await expect.poll(() => groupOf(orcaPage, wt, partPage), T).toBe(bottom)
    await expect(selectedRoomTab(roomTabRow(orcaPage, bottom), partPage)).toBeVisible(T)
    await expect(treeA.locator(`[data-chat-room-tree-row="${partPage}"]`)).toBeVisible(T)

    // Journey 2: Part 2's own tab row "+" → New terminal opens in Part 2.
    const partTerminal = await newTab(orcaPage, wt, 'terminal', () =>
      pick(orcaPage, roomTabRow(orcaPage, bottom).locator('[data-room-view-add]'), 'New Terminal')
    )
    await expect.poll(() => groupOf(orcaPage, wt, partTerminal), T).toBe(bottom)
    await expect(treeA.locator(`[data-chat-room-tree-row="${partTerminal}"]`)).toBeVisible(T)

    // Journey 1: room A on screen, "+" on room B's row → New terminal. It opens in room B.
    const bTerminal = await newTab(orcaPage, wt, 'terminal', () =>
      pick(orcaPage, treeB.locator(`[data-chat-room-tree-add="${notes}"]`), 'New Terminal')
    )
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    await expect(selectedRoomTab(roomTabRow(orcaPage), bTerminal)).toBeVisible(T)
    await expect(treeB.locator(`[data-chat-room-tree-row="${bTerminal}"]`)).toBeVisible(T)
    await expect(treeA.locator(`[data-chat-room-tree-row="${bTerminal}"]`)).toHaveCount(0)

    // Rule 3: a press in room A's chat, then room B on screen and a link in room B's chat. The page
    // opens in room B, not in room A (the last chat pressed before).
    const pressInChat = (session: string) =>
      expect
        .poll(
          () =>
            orcaPage.evaluate(
              ({ wt, session }) => {
                const id = window
                  .__store!.getState()
                  .unifiedTabsByWorktree[wt]?.find((t) => t.entityId === session)?.id
                const target = document.querySelector(
                  `[data-structured-agent-session-overlay-tab-id="${id}"] button`
                )
                target?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
                return target !== null
              },
              { wt, session }
            ),
          T
        )
        .toBe(true)
    await showChat('Fix the checkout bug')
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await pressInChat(a)
    await showChat('Write the release notes')
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    await pressInChat(b)
    const linked = await openPage('release-link', {})
    await expect(treeB.locator(`[data-chat-room-tree-row="${linked}"]`)).toBeVisible(T)
    await expect(treeA.locator(`[data-chat-room-tree-row="${linked}"]`)).toHaveCount(0)
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)

    // Journey 3: an emulator open in room A (made on its right side, so room A owns it). Asked
    // from room B ("Go to Mobile Emulator" once one is open), it is shown in room A, not taken.
    await showChat('Fix the checkout bug')
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    const emulator = await orcaPage.evaluate(
      ({ wt, pane }) =>
        window.__store!.getState().createUnifiedTab(wt, 'simulator', {
          label: 'Mobile emulator',
          targetGroupId: pane
        }).id,
      { wt, pane: top }
    )
    await showChat('Write the release notes')
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    await expect(treeA.locator(`[data-chat-room-tree-row="${emulator}"]`)).toBeVisible(T)
    await pick(
      orcaPage,
      treeB.locator(`[data-chat-room-tree-add="${notes}"]`),
      'Go to Mobile Emulator'
    )
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await expect(selectedRoomTab(roomTabRow(orcaPage, top), emulator)).toBeVisible(T)
    await expect(treeA.locator(`[data-chat-room-tree-row="${emulator}"]`)).toBeVisible()
    expect(await tabIds(orcaPage, wt, 'simulator')).toEqual([emulator])

    // "Move it here" moves it into room B, in the part that asked, and shows room B.
    await orcaPage.getByRole('button', { name: 'Move it here' }).click()
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    await expect(treeB.locator(`[data-chat-room-tree-row="${emulator}"]`)).toBeVisible(T)
    await expect(selectedRoomTab(roomTabRow(orcaPage), emulator)).toBeVisible(T)

    // Asked again from room B, where it now lives: shown, no offer.
    await showChat('Fix the checkout bug')
    await expect(shownChat('Fix the checkout bug')).toHaveCount(1, T)
    await pick(
      orcaPage,
      treeB.locator(`[data-chat-room-tree-add="${notes}"]`),
      'Go to Mobile Emulator'
    )
    await expect(shownChat('Write the release notes')).toHaveCount(1, T)
    await expect(selectedRoomTab(roomTabRow(orcaPage), emulator)).toBeVisible(T)
    expect(await tabIds(orcaPage, wt, 'simulator')).toEqual([emulator])
  } finally {
    close()
  }
})
