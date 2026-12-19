import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { makeChatRoom } from './chat-room-hook'
import {
  expectStripPage,
  guests,
  makeChat,
  openPage,
  openPageFromChat,
  pageTabId,
  roomPanes,
  servePages,
  type Chat
} from './chat-room-e2e-setup'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { createTerminalTabFromMenu } from '../terminal/layout/terminal-tab-menu'
import { enableNativeChatSetting } from '../agents/session-fixtures/native-chat-transcript-fixture'
import { roomTabRow, selectedRoomTab } from './room-tabs-e2e'
import { putBeside } from './outside-splits-e2e'

// Forca fork only (fleet/plans/spaces-rooms.md, step 3): two chats in one workspace become rooms.
// Switching between them swaps both sides; each keeps its own tabs and width; pages never reload.

/** The chat's share of the room split (the split with the left room pane first). */
function roomRatio(page: Page, worktreeId: string): Promise<number | null> {
  return page.evaluate((id) => {
    const left = JSON.parse(localStorage.getItem('forca.chatRooms.rooms.v1') ?? '{}')?.panes?.[id]
      ?.left
    type Node = { type: string; groupId?: string; ratio?: number; first?: Node; second?: Node }
    const find = (node: Node | undefined): number | null => {
      if (!node || node.type !== 'split') {
        return null
      }
      if (node.first?.type === 'leaf' && node.first.groupId === left) {
        return node.ratio ?? 0.5
      }
      return find(node.first) ?? find(node.second)
    }
    return find(window.__store?.getState().layoutByWorktree[id] as Node | undefined)
  }, worktreeId)
}

function activeRightTitle(page: Page, worktreeId: string, right: string): Promise<string> {
  return page.evaluate(
    ({ worktreeId, right }) => {
      const state = window.__store?.getState()
      const group = state?.groupsByWorktree[worktreeId]?.find((entry) => entry.id === right)
      const tab = state?.unifiedTabsByWorktree[worktreeId]?.find(
        (entry) => entry.id === group?.activeTabId
      )
      return (
        state?.browserTabsByWorktree[worktreeId]?.find((page) => page.id === tab?.entityId)
          ?.title ?? ''
      )
    },
    { worktreeId, right }
  )
}

test('two chat rooms in one workspace swap both sides and keep their tabs and width', async ({
  electronApp,
  orcaPage
}) => {
  // Two chats, four pages from the CLI, and a dozen room switches each waiting on main's frames.
  test.setTimeout(180_000)
  await waitForSessionReady(orcaPage)
  const hits = new Map<string, number>()
  const { server, base } = await servePages(hits)
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    await enableNativeChatSetting(orcaPage)
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    await createTerminalTabFromMenu(orcaPage)
    const chatB = await makeChat(orcaPage, worktreeId, 'b')
    await openPageFromChat(electronApp, orcaPage, worktreeId, chatA, `${base}/a1`)
    await openPageFromChat(electronApp, orcaPage, worktreeId, chatB, `${base}/b1`)
    await expect.poll(() => hits.get('/b1') ?? 0).toBe(1)

    // Room A: chat A, with one page, made a room.
    const show = (chat: Chat) =>
      orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
    await show(chatA)
    // With one tab, the chip row has no "Make it a room" (it shows from 2).
    await expect(orcaPage.locator('[data-chat-room-open]:visible')).toHaveCount(0)
    await makeChatRoom(orcaPage, chatA.key)
    const barA = orcaPage.locator(`[data-chat-room-tree-button="${chatA.key}"]`)
    await expect(barA).toBeVisible()
    // Chat B shared chat A's pane, so A got a pane of its own; B's pane stays as it was.
    const { left, right } = await roomPanes(orcaPage, worktreeId)
    await expect.poll(() => tabGroup(orcaPage, worktreeId, chatA.tabId)).toBe(left)
    expect(await tabGroup(orcaPage, worktreeId, chatB.tabId)).not.toBe(left)
    const strip = orcaPage.locator(`[data-tab-group-strip-id="${right}"]`)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', true)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page B1', false)
    await expect.poll(() => roomRatio(orcaPage, worktreeId)).toBeCloseTo(0.38, 2)

    // An agent page opened while the room is on screen lands on its right and is the room's.
    await openPage(electronApp, worktreeId, chatA, `${base}/a2`)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A2', true)

    // Room A gets a wider chat: the divider moves 2% per arrow key.
    const divider = roomDivider(orcaPage, left)
    // The room's divider says how to use it and reads out the room's own 25–70% range.
    await expect(divider).toHaveAttribute('title', 'Drag to resize. Double-click to reset.')
    await expect(divider).toHaveAttribute('aria-valuemin', '25')
    await expect(divider).toHaveAttribute('aria-valuemax', '70')
    await divider.focus()
    for (let step = 0; step < 3; step += 1) {
      await divider.press('ArrowRight')
    }
    await expect.poll(() => roomRatio(orcaPage, worktreeId)).toBeCloseTo(0.44, 2)
    // The sidebar folds several agents behind one summary; unfold it to see the rows.
    await orcaPage.getByRole('button', { name: /^Expand All/ }).click()
    await expect(orcaPage.locator(`[data-chat-room-tree="${chatA.key}"]`)).toBeVisible()
    await orcaPage.screenshot({ path: '/tmp/forca-step3-room.png' })
    // One header: the tree button and the room's ⋯ sit in the chat's own header, and the left
    // pane has no tab strip.
    const header = orcaPage.locator('.pane-title-bar').filter({ has: barA })
    await expect(header).toHaveCount(1)
    // Like the header's other actions, the room's ⋯ shows while the chat's pane has focus.
    await orcaPage.evaluate(({ id, left }) => window.__store?.getState().focusGroup(id, left), {
      id: worktreeId,
      left
    })
    await expect(header.locator(`[data-chat-room-menu="${chatA.key}"]`)).toBeVisible()
    await expect(orcaPage.locator(`[data-tab-group-strip-id="${left}"]`)).toHaveCount(0)
    // The tree button's tooltip names its shortcut, as the person has it bound.
    await barA.hover()
    await expect(orcaPage.getByRole('tooltip').first()).toHaveText(/^Hide the tab tree\s*\S*T$/)
    await orcaPage.screenshot({ path: '/tmp/forca-fix3-room-header.png' })
    await orcaPage.mouse.move(600, 600)

    // ⌃Tab steps through the room's right side only.
    const before = await activeRightTitle(orcaPage, worktreeId, right)
    await orcaPage.keyboard.press('Control+Tab')
    await expect.poll(() => activeRightTitle(orcaPage, worktreeId, right)).not.toBe(before)
    await expect.poll(() => activeRightTitle(orcaPage, worktreeId, right)).toMatch(/^Page A[12]$/)

    // The all-tabs view: every tab as a card, closed with Esc.
    await orcaPage.locator('[data-chat-room-all-tabs-button]').click()
    const allTabs = orcaPage.locator('[data-chat-room-all-tabs]')
    await expect(allTabs).toBeVisible()
    await expect(allTabs.locator('[data-chat-room-card]')).toHaveCount(2)
    await orcaPage.screenshot({ path: '/tmp/forca-step3-alltabs.png' })
    // Esc pressed outside the view (here on the room's tree button) is not the view's.
    await barA.focus()
    await orcaPage.keyboard.press('Escape')
    await expect(allTabs).toBeVisible()
    // Arrow keys move between cards; Enter in the search box opens the top match.
    const search = allTabs.getByRole('textbox')
    const cardButtons = allTabs.locator('[data-chat-room-card-button]')
    await search.focus()
    await search.press('ArrowDown')
    await expect(cardButtons.first()).toBeFocused()
    await orcaPage.keyboard.press('ArrowRight')
    await expect(cardButtons.nth(1)).toBeFocused()
    await search.fill('a2')
    await search.press('Enter')
    await expect(allTabs).toBeHidden()
    await expect.poll(() => activeRightTitle(orcaPage, worktreeId, right)).toBe('Page A2')
    // Esc in the view closes it.
    await orcaPage.locator('[data-chat-room-all-tabs-button]').click()
    await expect(allTabs).toBeVisible()
    await orcaPage.keyboard.press('Escape')
    await expect(allTabs).toBeHidden()
    const pagesBefore = await guests(electronApp)
    const shownInA = await activeRightTitle(orcaPage, worktreeId, right)

    // Room B: chat B made a room. Both sides swap; the width is B's own.
    await show(chatB)
    await makeChatRoom(orcaPage, chatB.key)
    const barB = orcaPage.locator(`[data-chat-room-tree-button="${chatB.key}"]`)
    await expect(barB).toBeVisible()
    await expectStripPage(orcaPage, strip, worktreeId, 'Page B1', true)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', false)
    await expect.poll(() => roomRatio(orcaPage, worktreeId)).toBeCloseTo(0.38, 2)

    // The chat stays between 25% and 70%; a double-click puts it back to 38%.
    await divider.focus()
    for (let step = 0; step < 12; step += 1) {
      await divider.press('ArrowLeft')
    }
    await expect.poll(() => roomRatio(orcaPage, worktreeId)).toBeCloseTo(0.25, 2)
    await divider.dblclick()
    await expect.poll(() => roomRatio(orcaPage, worktreeId)).toBeCloseTo(0.38, 2)
    await orcaPage.screenshot({ path: '/tmp/forca-step3-room2.png' })

    // Back and forth: each room returns with its own tabs, last tab and width.
    for (let round = 0; round < 3; round += 1) {
      await show(chatA)
      await expect(barA).toBeVisible()
      await expect.poll(() => activeRightTitle(orcaPage, worktreeId, right)).toBe(shownInA)
      await expect.poll(() => roomRatio(orcaPage, worktreeId)).toBeCloseTo(0.44, 2)
      await show(chatB)
      await expect(barB).toBeVisible()
      await expect.poll(() => activeRightTitle(orcaPage, worktreeId, right)).toBe('Page B1')
      await expect.poll(() => roomRatio(orcaPage, worktreeId)).toBeCloseTo(0.38, 2)
    }

    // A tree row selects its tab on the right, bringing its room on screen.
    await orcaPage
      .locator(`[data-chat-room-tree="${chatA.key}"] [data-chat-room-tree-row]`)
      .first()
      .click()
    await expect(barA).toBeVisible()

    // No page reloaded: one request each, and the same webview guests as before.
    expect(hits.get('/a1')).toBe(1)
    expect(hits.get('/a2')).toBe(1)
    expect(hits.get('/b1')).toBe(1)
    expect(await guests(electronApp)).toEqual(pagesBefore)

    // A page opened from a terminal in room A is room A's, not the terminal's.
    await orcaPage.locator('[data-chat-room-all-tabs-button]').click()
    await orcaPage.getByRole('button', { name: 'New terminal' }).click()
    const activeRight = () =>
      orcaPage.evaluate(
        ({ id, right }) => {
          const state = window.__store?.getState()
          const group = state?.groupsByWorktree[id]?.find((entry) => entry.id === right)
          const tab = state?.unifiedTabsByWorktree[id]?.find(
            (entry) => entry.id === group?.activeTabId
          )
          return { id: tab?.id ?? '', kind: tab?.contentType ?? '' }
        },
        { id: worktreeId, right }
      )
    await expect.poll(async () => (await activeRight()).kind).toBe('terminal')
    const terminalTabId = (await activeRight()).id
    await openPage(
      electronApp,
      worktreeId,
      { tabId: terminalTabId, terminalId: '', key: `tab:${terminalTabId}` },
      `${base}/a3`
    )
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A3', true)
    const a3 = await pageTabId(orcaPage, worktreeId, 'Page A3')
    await expect
      .poll(() =>
        orcaPage.evaluate(
          ({ id, tabId }) =>
            JSON.parse(localStorage.getItem('forca.chatRooms.tabOwners.v1') ?? '{}')[id]?.links?.[
              tabId
            ]?.chat ?? null,
          { id: worktreeId, tabId: a3 }
        )
      )
      .toBe(chatA.key)
  } finally {
    server.close()
  }
})

/** The divider between the room's two panes (the one right after the left pane). */
function roomDivider(page: Page, left: string) {
  return page.locator(`*:has([data-tab-group-body-id="${left}"]) + .tab-group-split-resize-handle`)
}

function tabGroup(page: Page, worktreeId: string, tabId: string): Promise<string> {
  return page.evaluate(
    ({ worktreeId, tabId }) =>
      window.__store?.getState().unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.id === tabId)
        ?.groupId ?? '',
    { worktreeId, tabId }
  )
}

test('the right side shows only the chat on the left: after a close, and for a plain chat', async ({
  electronApp,
  orcaPage
}) => {
  // Two chats, a terminal and three pages, then a dozen room and chat switches.
  test.setTimeout(180_000)
  await waitForSessionReady(orcaPage)
  const hits = new Map<string, number>()
  const { server, base } = await servePages(hits)
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    await enableNativeChatSetting(orcaPage)
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    await createTerminalTabFromMenu(orcaPage)
    const chatB = await makeChat(orcaPage, worktreeId, 'b')
    await openPageFromChat(electronApp, orcaPage, worktreeId, chatA, `${base}/a1`)
    await openPageFromChat(electronApp, orcaPage, worktreeId, chatA, `${base}/a2`)
    await openPageFromChat(electronApp, orcaPage, worktreeId, chatB, `${base}/b1`)
    await expect.poll(() => hits.get('/b1') ?? 0).toBe(1)

    const show = (chat: Chat) =>
      orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
    const activate = async (title: string): Promise<void> => {
      const id = await pageTabId(orcaPage, worktreeId, title)
      await orcaPage.evaluate((tabId) => window.__store?.getState().activateTab(tabId), id)
    }
    await show(chatA)
    // Two open tabs: the chip row offers "Make it a room".
    await orcaPage.locator('[data-chat-room-open]:visible').click()
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatA.key}"]`)).toBeVisible()
    await show(chatB)
    await makeChatRoom(orcaPage, chatB.key)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatB.key}"]`)).toBeVisible()
    const { left, right } = await roomPanes(orcaPage, worktreeId)
    const strip = orcaPage.locator(`[data-tab-group-strip-id="${right}"]`)

    // B's page is the pane's most recent tab before A's: view B, back to A, view A2, close A2.
    await activate('Page B1')
    await show(chatA)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', true)
    await activate('Page A2')
    await expect.poll(() => activeRightTitle(orcaPage, worktreeId, right)).toBe('Page A2')
    const a2 = await pageTabId(orcaPage, worktreeId, 'Page A2')
    await orcaPage.evaluate((id) => window.__store?.getState().closeUnifiedTab(id), a2)
    // A's own page shows, not B's.
    await expect.poll(() => activeRightTitle(orcaPage, worktreeId, right)).toBe('Page A1')
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', true)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page B1', false)

    // Made a chat again, A still sees only its own page on the right.
    // Like the header's other actions, the room's ⋯ shows while the chat's pane has focus.
    await orcaPage.evaluate(({ id, left }) => window.__store?.getState().focusGroup(id, left), {
      id: worktreeId,
      left
    })
    await orcaPage.locator(`[data-chat-room-menu="${chatA.key}"]`).click()
    await orcaPage.getByRole('menuitem', { name: 'Make it a chat' }).click()
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatA.key}"]`)).toHaveCount(0)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', true)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page B1', false)
    await expect.poll(() => activeRightTitle(orcaPage, worktreeId, right)).toBe('Page A1')

    // A page opened beside the plain chat lands on the right, as the chat's, not next to it.
    await orcaPage.evaluate(
      ({ id, url, left }) => {
        const state = window.__store?.getState()
        state?.focusGroup(id, left)
        state?.createBrowserTab(id, url, { activate: true })
      },
      { id: worktreeId, url: `${base}/a4`, left }
    )
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A4', true)
    const a4 = await pageTabId(orcaPage, worktreeId, 'Page A4')
    expect(await tabGroup(orcaPage, worktreeId, a4)).toBe(right)

    // A plain chat with no tabs of its own: the right side folds away; B's page is not shown.
    for (const title of ['Page A1', 'Page A4']) {
      const id = await pageTabId(orcaPage, worktreeId, title)
      await orcaPage.evaluate((tabId) => window.__store?.getState().closeUnifiedTab(tabId), id)
    }
    await expect(orcaPage.locator('[data-chat-room-folded]')).toHaveCount(1)
    await expect(orcaPage.locator(`[data-tab-group-body-id="${right}"]`)).toHaveCount(0)
    const pageBox = await orcaPage.evaluate(() =>
      [...document.querySelectorAll('[data-browser-overlay-tab-id]')].map((element) => {
        const rect = element.getBoundingClientRect()
        return rect.width * rect.height
      })
    )
    // Pages left in the folded pane draw nowhere.
    expect(pageBox.every((area) => area === 0)).toBe(true)
    await orcaPage.screenshot({ path: '/tmp/forca-fix2-plain-chat.png' })

    // Back to room B: its own page again.
    await show(chatB)
    await expect.poll(() => activeRightTitle(orcaPage, worktreeId, right)).toBe('Page B1')
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', false)

    // Chat B's tab closes: its page has no living owner now. It lists under Pages, not under chat
    // A, so chat A's side still shows nothing.
    await show(chatA)
    await orcaPage.evaluate((id) => window.__store?.getState().closeUnifiedTab(id), chatB.tabId)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page B1', false)
    await expect(orcaPage.locator('[data-chat-room-folded]')).toHaveCount(1)
  } finally {
    server.close()
  }
})

test('a room leaves the person’s terminal in its own pane, with its strip', async ({
  orcaPage
}) => {
  // A chat, a terminal and the room's own pane each wait on main's layout frames.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
  await enableNativeChatSetting(orcaPage)
  const chat = await makeChat(orcaPage, worktreeId, 'solo')
  await createTerminalTabFromMenu(orcaPage)
  const terminal = await orcaPage.evaluate(
    ({ id, chatTabId }) =>
      window.__store
        ?.getState()
        .unifiedTabsByWorktree[id]?.find(
          (tab) => tab.contentType === 'terminal' && tab.id !== chatTabId
        )?.id ?? '',
    { id: worktreeId, chatTabId: chat.tabId }
  )
  expect(terminal).not.toBe('')
  const ownPane = await tabGroup(orcaPage, worktreeId, terminal)
  expect(await tabGroup(orcaPage, worktreeId, chat.tabId)).toBe(ownPane)

  await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
  await makeChatRoom(orcaPage, chat.key)
  const { left } = await roomPanes(orcaPage, worktreeId)
  // The chat moved to a pane of its own; the terminal stayed. The room fills the window, so the
  // terminal's pane is out of sight until the person asks for it; then its strip still shows it.
  expect(left).not.toBe(ownPane)
  await expect.poll(() => tabGroup(orcaPage, worktreeId, chat.tabId)).toBe(left)
  expect(await tabGroup(orcaPage, worktreeId, terminal)).toBe(ownPane)
  const strip = orcaPage.locator(`[data-tab-group-strip-id="${ownPane}"]`)
  await expect(strip).toHaveCount(0)
  // "Beside" on the terminal puts it beside the room, as a split (simple-screens.md step 6).
  await putBeside(orcaPage, worktreeId, terminal)
  await expect(strip).toBeVisible()
  await expect(strip.locator('[data-tab-id]')).toHaveCount(1)
  await orcaPage.screenshot({ path: '/tmp/forca-fix3-left-pane.png' })
})

test("an empty room's head names no other chat's page, and its chat header is solid", async ({
  electronApp,
  orcaPage
}) => {
  // Two chats, a terminal and a served page take longer to set up than the default allows.
  test.setTimeout(180_000)
  await waitForSessionReady(orcaPage)
  const hits = new Map<string, number>()
  const { server, base } = await servePages(hits)
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    await enableNativeChatSetting(orcaPage)
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    await createTerminalTabFromMenu(orcaPage)
    const chatB = await makeChat(orcaPage, worktreeId, 'b')
    await openPage(electronApp, worktreeId, chatB, `${base}/b1`)
    await expect.poll(() => hits.get('/b1') ?? 0).toBe(1)
    const show = (chat: Chat) =>
      orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
    await show(chatB)
    await makeChatRoom(orcaPage, chatB.key)
    await expect(selectedRoomTab(roomTabRow(orcaPage))).toHaveCount(1)

    // Room A owns nothing; B's page stays the right pane's active tab, under "Nothing open yet".
    await show(chatA)
    await makeChatRoom(orcaPage, chatA.key)
    await expect(orcaPage.locator('[data-chat-room-cover="empty"]')).toBeVisible()
    // Its tab row is there, with none of B's tabs in it.
    await expect(roomTabRow(orcaPage)).toHaveCount(1)
    await expect(roomTabRow(orcaPage).locator('[data-room-tab]')).toHaveCount(0)

    // The header with the room's name hides message text that scrolls under it.
    const headerBackground = await orcaPage
      .locator(`.pane-title-bar:has([data-chat-room-tree-button="${chatA.key}"])`)
      .evaluate((element) => getComputedStyle(element).backgroundColor)
    expect(headerBackground).not.toBe('rgba(0, 0, 0, 0)')
  } finally {
    server.close()
  }
})
