import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { stubPathEnv } from './room-tree-e2e-setup'
import { agentTools, groupOf, startChat, T } from './room-two-chats-e2e-setup'
import { makeChatRoom } from './chat-room-hook'
import { roomTabRow, selectedRoomTab } from './room-tabs-e2e'
import { savedSplits, splitOnScreen } from './outside-splits-e2e'

// Forca fork only (fleet/plans/simple-screens.md, "Outside rooms: a split", build step 6): an
// outside split shows independent things side by side, each part its own card with a gap. A part
// is one of the person's own things or a whole room (which keeps its own parts inside its card).
// It is made with "Beside" in a row's menu, ⌥-click on a row outside the room on screen, or by
// dragging a row onto an edge of the whole screen. Up to four parts. "Unsplit" closes nothing.
// An agent's new tab joins its room and never changes the split. A fake `claude` answers.

test.use({ orcaAppExtraEnv: stubPathEnv })

function ownerOf(page: Page, wt: string, tabId: string): Promise<string | null> {
  return page.evaluate(
    ({ wt, tabId }) => window.__forcaChatRooms?.ownerOf(wt, tabId)?.chat ?? null,
    { wt, tabId }
  )
}

function tabCount(page: Page, wt: string): Promise<number> {
  return page.evaluate(
    (id) => window.__store!.getState().unifiedTabsByWorktree[id]?.length ?? 0,
    wt
  )
}

/** Drags a sidebar row onto an edge of the screen, checking the edges light up meanwhile. */
async function dragToEdge(page: Page, row: Locator, edge: 'left' | 'right'): Promise<void> {
  const edges = page.locator('[data-screen-edge-drop]')
  const target = page.locator(`[data-screen-edge-drop="${edge}"]`)
  await expect(async () => {
    try {
      const a = await row.boundingBox()
      if (!a) {
        throw new Error('Row is not laid out')
      }
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
      await page.mouse.down()
      await page.mouse.move(a.x + a.width / 2 + 4, a.y + a.height / 2 + 6, { steps: 5 })
      // A native drag in the test window sometimes does not start: try again then.
      await expect(edges).toHaveCount(4, { timeout: 2_000 })
      const b = await target.boundingBox()
      if (!b) {
        throw new Error('Edge is not laid out')
      }
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 20 })
      await expect(target).toHaveAttribute('data-drag-over', '')
    } finally {
      await page.mouse.up()
    }
  }).toPass(T)
  await expect(edges).toHaveCount(0, T)
}

test('outside splits: Beside, ⌥-click and screen edges, a room part, four at most', async ({
  electronApp,
  orcaPage
}) => {
  // Why: a chat starts in the real app, and each part waits for main to move tabs.
  test.setTimeout(240_000)
  await waitForSessionReady(orcaPage)
  const wt = await waitForActiveWorktree(orcaPage)
  const { terminal, openPage, close } = await agentTools(electronApp, orcaPage, wt)
  try {
    // The person's own things, open before any chat.
    const site = await terminal('site', {})
    const db = await terminal('db', {})
    const logs = await terminal('logs', {})
    const extra = await terminal('extra', {})
    const tabsRow = (id: string) => orcaPage.locator(`[data-forca-workspace-open-tab="${id}"]`)
    await expect(tabsRow(extra)).toBeVisible(T)

    // Chat A's room, on screen, with a page and a terminal its agent opened.
    const a = await startChat(orcaPage, wt, 'Fix the checkout bug')
    const key = `session:${a}`
    await makeChatRoom(orcaPage, key)
    const asA = { ORCA_AGENT_SESSION_ID: a }
    const checkout = await openPage('checkout', asA)
    const tests = await terminal('unit tests', asA)
    await orcaPage.evaluate(
      ({ wt, tabId }) => window.__store!.getState().activateTab(tabId, { worktreeId: wt }),
      { wt, tabId: checkout }
    )
    await expect(selectedRoomTab(roomTabRow(orcaPage), checkout)).toBeVisible(T)
    const top = await groupOf(orcaPage, wt, checkout)

    // ⌥-click on a row of the room on screen is still "Show too": the room gets a second part.
    const tree = orcaPage.locator(`[data-chat-room-tree="${key}"]`).first()
    await tree.locator(`[data-chat-room-tree-row="${tests}"]`).click({ modifiers: ['Alt'] })
    await expect(roomTabRow(orcaPage)).toHaveCount(2, T)
    await expect.poll(() => groupOf(orcaPage, wt, tests), T).not.toBe(top)
    const second = await groupOf(orcaPage, wt, tests)
    expect(await savedSplits(orcaPage, wt)).toEqual([])

    // 1. "Beside" in the site row's menu: a split of the room and site, each a card.
    await tabsRow(site).click({ button: 'right' })
    await orcaPage.locator(`[data-split-beside="${site}"]`).click()
    const split = orcaPage.locator('[data-outside-split]')
    const cards = orcaPage.locator('[data-outside-split-card]')
    await expect(split).toHaveCount(1, T)
    await expect(cards).toHaveCount(2, T)
    await expect
      .poll(() => savedSplits(orcaPage, wt), T)
      .toEqual([
        [
          { kind: 'room', chat: key },
          { kind: 'tab', tabId: site }
        ]
      ])
    const splitId = await splitOnScreen(orcaPage, wt)
    expect(splitId).not.toBeNull()
    // The room keeps its own two parts inside its card; site's pane is the other card.
    const roomCard = cards.filter({ has: orcaPage.locator(`[data-tab-group-body-id="${top}"]`) })
    await expect(roomCard).toHaveCount(1)
    await expect(roomCard.locator(`[data-tab-group-body-id="${second}"]`)).toHaveCount(1)
    const sitePane = await groupOf(orcaPage, wt, site)
    await expect(
      cards.filter({ has: orcaPage.locator(`[data-tab-group-body-id="${sitePane}"]`) })
    ).toHaveCount(1)
    // A visible gap between the cards, unlike the thin line between a room's parts.
    const [first, next] = await cards.evaluateAll((all) =>
      all.map((card) => card.getBoundingClientRect().toJSON() as { x: number; width: number })
    )
    expect(next.x - (first.x + first.width)).toBeGreaterThanOrEqual(4)
    // Site is still the person's own: in Tabs, under no chat.
    expect(await ownerOf(orcaPage, wt, site)).toBeNull()
    await expect(tabsRow(site)).toBeVisible()
    await orcaPage.screenshot({ path: '/tmp/forca-outside-split-two.png' })

    // 2. ⌥-click on the db row: the split grows to three, db last.
    await tabsRow(db).click({ modifiers: ['Alt'] })
    await expect(cards).toHaveCount(3, T)
    await expect.poll(async () => (await savedSplits(orcaPage, wt))[0]?.length, T).toBe(3)
    expect((await savedSplits(orcaPage, wt))[0]?.at(-1)).toEqual({ kind: 'tab', tabId: db })
    // Each own thing has a pane of its own.
    const panes = new Set([
      await groupOf(orcaPage, wt, site),
      await groupOf(orcaPage, wt, db),
      top,
      second
    ])
    expect(panes.size).toBe(4)

    // 3. The logs row dragged onto the screen's left edge: a fourth part, first.
    await dragToEdge(orcaPage, tabsRow(logs), 'left')
    await expect(cards).toHaveCount(4, T)
    await expect
      .poll(async () => (await savedSplits(orcaPage, wt))[0]?.[0], T)
      .toEqual({
        kind: 'tab',
        tabId: logs
      })
    expect(await splitOnScreen(orcaPage, wt)).toBe(splitId)
    await orcaPage.screenshot({ path: '/tmp/forca-outside-split-four.png' })

    // 4. Four at most: "Beside" is disabled and says why; ⌥-click changes nothing.
    await tabsRow(extra).click({ button: 'right' })
    const beside = orcaPage.locator(`[data-split-beside="${extra}"]`)
    await expect(beside).toHaveAttribute('aria-disabled', 'true', T)
    await expect(beside).toContainText('A split shows up to four parts')
    await orcaPage.keyboard.press('Escape')
    await expect(beside).toHaveCount(0, T)
    await tabsRow(extra).click({ modifiers: ['Alt'] })
    await expect(cards).toHaveCount(4)
    expect((await savedSplits(orcaPage, wt))[0]).toHaveLength(4)

    // 5. An agent's new tab joins its room, unselected: the split stays as it is.
    const later = await openPage('later', asA)
    await expect.poll(() => ownerOf(orcaPage, wt, later), T).toBe(key)
    await expect
      .poll(async () => [top, second].includes(await groupOf(orcaPage, wt, later)), T)
      .toBe(true)
    expect(await splitOnScreen(orcaPage, wt)).toBe(splitId)
    await expect(cards).toHaveCount(4)
    expect((await savedSplits(orcaPage, wt))[0]).toHaveLength(4)

    // 6. Unsplit closes nothing and changes no room.
    const before = await tabCount(orcaPage, wt)
    await orcaPage.evaluate(({ wt, id }) => window.__forcaSplits?.unsplit(wt, id ?? ''), {
      wt,
      id: splitId
    })
    await expect(split).toHaveCount(0, T)
    expect(await savedSplits(orcaPage, wt)).toEqual([])
    expect(await splitOnScreen(orcaPage, wt)).toBeNull()
    expect(await tabCount(orcaPage, wt)).toBe(before)
    expect(await groupOf(orcaPage, wt, tests)).toBe(second)
    expect(await groupOf(orcaPage, wt, checkout)).toBe(top)
    expect(await ownerOf(orcaPage, wt, site)).toBeNull()

    // 7. Dragging the chat's row onto the right edge, from the person's own site: the whole room
    // goes beside it.
    await tabsRow(site).click()
    await expect(orcaPage.locator(`[data-tab-group-body-id="${top}"]`)).toHaveCount(0, T)
    await dragToEdge(orcaPage, orcaPage.locator(`[data-room-move-in="${key}"]`).first(), 'right')
    await expect(cards).toHaveCount(2, T)
    await expect
      .poll(() => savedSplits(orcaPage, wt), T)
      .toEqual([
        [
          { kind: 'tab', tabId: site },
          { kind: 'room', chat: key }
        ]
      ])
    await expect(roomCard).toHaveCount(1, T)
    await orcaPage.screenshot({ path: '/tmp/forca-outside-split-room.png' })
  } finally {
    close()
  }
})

test('a thing that is not a part shows alone; the split stays on the shelf (FOR-462)', async ({
  electronApp,
  orcaPage
}) => {
  // Why: each part waits for main to move tabs into their own panes.
  test.setTimeout(180_000)
  await waitForSessionReady(orcaPage)
  const wt = await waitForActiveWorktree(orcaPage)
  const { terminal, close } = await agentTools(electronApp, orcaPage, wt)
  try {
    // The person's own things, all in one pane: db shell, staging and docs.
    const db = await terminal('db shell', {})
    const staging = await terminal('staging', {})
    const docs = await terminal('docs', {})
    const tabsRow = (id: string) => orcaPage.locator(`[data-forca-workspace-open-tab="${id}"]`)
    await expect(tabsRow(docs)).toBeVisible(T)

    // A split "staging | docs": click staging, ⌥-click docs. Docs gets a pane of its own.
    await tabsRow(staging).click()
    await tabsRow(docs).click({ modifiers: ['Alt'] })
    const cards = orcaPage.locator('[data-outside-split-card]')
    await expect(cards).toHaveCount(2, T)
    const splitId = await splitOnScreen(orcaPage, wt)
    expect(splitId).not.toBeNull()
    const shelfRow = orcaPage.locator(`[data-side-by-side-row="${splitId}"]`)
    await expect(shelfRow).toHaveAttribute('data-side-by-side-on', '', T)
    const stagingPane = await groupOf(orcaPage, wt, staging)
    const docsPane = await groupOf(orcaPage, wt, docs)
    expect(await groupOf(orcaPage, wt, db)).toBe(stagingPane)
    expect(docsPane).not.toBe(stagingPane)
    const body = (pane: string) => orcaPage.locator(`[data-tab-group-body-id="${pane}"]`)

    // db shell is not a part (it only shares staging's pane): it shows alone, across the screen.
    await tabsRow(db).click()
    await expect(cards).toHaveCount(0, T)
    await expect(body(stagingPane)).toHaveCount(1, T)
    await expect(body(docsPane)).toHaveCount(0, T)
    await expect
      .poll(() =>
        orcaPage.evaluate(
          ({ wt, pane }) =>
            window.__store!.getState().groupsByWorktree[wt]?.find((g) => g.id === pane)
              ?.activeTabId,
          { wt, pane: stagingPane }
        )
      )
      .toBe(db)
    expect(await splitOnScreen(orcaPage, wt)).toBeNull()
    // The split stays saved on the shelf, no longer highlighted. Only db shell's row is lit.
    expect(await savedSplits(orcaPage, wt)).toEqual([
      [
        { kind: 'tab', tabId: staging },
        { kind: 'tab', tabId: docs }
      ]
    ])
    await expect(shelfRow).toBeVisible()
    await expect(shelfRow).not.toHaveAttribute('data-side-by-side-on', '', T)
    await expect(shelfRow).not.toHaveAttribute('data-forca-active-glass', 'true')
    await expect(tabsRow(db).first()).toHaveAttribute('data-forca-active-glass', 'true', T)
    await expect(tabsRow(docs).first()).not.toHaveAttribute('data-forca-active-glass', 'true')
    await orcaPage.screenshot({ path: '/tmp/forca-split-not-a-part.png' })

    // A part of the saved split, clicked while that split is not on screen, also shows alone.
    await tabsRow(docs).click()
    await expect(body(docsPane)).toHaveCount(1, T)
    await expect(body(stagingPane)).toHaveCount(0, T)
    await expect(cards).toHaveCount(0)
    await expect(shelfRow).not.toHaveAttribute('data-side-by-side-on', '')

    // The shelf row brings the split back, highlighted.
    await shelfRow.click()
    await expect(cards).toHaveCount(2, T)
    await expect(shelfRow).toHaveAttribute('data-side-by-side-on', '', T)
    expect(await splitOnScreen(orcaPage, wt)).toBe(splitId)
  } finally {
    close()
  }
})
