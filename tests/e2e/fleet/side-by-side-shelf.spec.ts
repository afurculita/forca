import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { stubPathEnv } from './room-tree-e2e-setup'
import { agentTools, groupOf, startChat, T } from './room-two-chats-e2e-setup'
import { makeChatRoom } from './chat-room-hook'
import { savedSplits, splitOnScreen } from './outside-splits-e2e'

// Forca fork only (fleet/plans/simple-screens.md, "How the sidebar shows an outside split", build
// step 7): the "Side by side" shelf just above Tabs. It shows only while a split exists, one row
// per split naming its parts ("site | chat" side by side, "db / notes" one above the other). The
// split on screen is highlighted, a click brings a split back, and "Unsplit" on hover removes the
// row and closes nothing. The parts' own rows stay where they are, and clicking one keeps the
// split on screen and gives that part's card the cue. A fake `claude` answers.

test.use({ orcaAppExtraEnv: stubPathEnv })

function tabCount(page: Page, wt: string): Promise<number> {
  return page.evaluate(
    (id) => window.__store!.getState().unifiedTabsByWorktree[id]?.length ?? 0,
    wt
  )
}

function focusedPane(page: Page, wt: string): Promise<string> {
  return page.evaluate((id) => window.__store!.getState().activeGroupIdByWorktree[id] ?? '', wt)
}

function putBesideAt(page: Page, wt: string, tabId: string, edge: 'bottom' | 'right') {
  return page.evaluate(({ wt, tabId, edge }) => window.__forcaSplits?.putBeside(wt, tabId, edge), {
    wt,
    tabId,
    edge
  })
}

test('the Side by side shelf: one row per split, bring back, Unsplit, the part cue', async ({
  electronApp,
  orcaPage
}) => {
  // Why: a chat starts in the real app, and each split waits for main to move tabs.
  test.setTimeout(240_000)
  await waitForSessionReady(orcaPage)
  const wt = await waitForActiveWorktree(orcaPage)
  const { terminal, close } = await agentTools(electronApp, orcaPage, wt)
  try {
    const site = await terminal('site', {})
    const db = await terminal('db', {})
    const notes = await terminal('notes', {})
    const tabsList = orcaPage.locator('[data-forca-sidebar-tabs]')
    const tabsRow = (id: string) => tabsList.locator(`[data-forca-workspace-open-tab="${id}"]`)
    // The name each Tabs row shows, which the shelf row repeats.
    const rowName = async (id: string) =>
      ((await tabsRow(id).locator('span.truncate').first().textContent()) ?? '').trim()
    await expect(tabsRow(notes)).toBeVisible(T)

    const shelf = orcaPage.locator('[data-side-by-side-shelf]')
    const shelfRows = orcaPage.locator('[data-side-by-side-row]')
    const shelfRow = (id: string) => orcaPage.locator(`[data-side-by-side-row="${id}"]`)
    const cards = orcaPage.locator('[data-outside-split-card]')

    // 1. No split, no shelf: the sidebar looks as before.
    await expect(shelf).toHaveCount(0)
    await expect(orcaPage.getByText('Side by side', { exact: true })).toHaveCount(0)

    // Chat A's room, on screen.
    const a = await startChat(orcaPage, wt, 'Fix the checkout bug')
    const key = `session:${a}`
    await makeChatRoom(orcaPage, key)
    const chatRow = orcaPage
      .locator('[data-forca-space-chat]')
      .filter({ hasText: 'Fix the checkout bug' })
      .first()
    await expect(chatRow).toBeVisible(T)
    await expect(shelf).toHaveCount(0)

    // 2. "Beside" on the site row: a split of the room and site. The shelf appears above Tabs
    // with one row naming both parts, side by side.
    await tabsRow(site).click({ button: 'right' })
    await orcaPage.locator(`[data-split-beside="${site}"]`).click()
    await expect(cards).toHaveCount(2, T)
    await expect.poll(() => splitOnScreen(orcaPage, wt), T).not.toBeNull()
    const first = (await splitOnScreen(orcaPage, wt)) ?? ''
    await expect(shelf).toHaveCount(1, T)
    await expect(shelf).toContainText('Side by side')
    await expect(shelfRows).toHaveCount(1)
    const siteName = await rowName(site)
    await expect(shelfRow(first).locator('[data-side-by-side-name]')).toHaveText(
      `Fix the checkout bug | ${siteName}`,
      T
    )
    // Just above the Tabs list.
    const shelfBox = await shelf.boundingBox()
    const tabsBox = await tabsList.boundingBox()
    expect(shelfBox && tabsBox && shelfBox.y + shelfBox.height <= tabsBox.y + 1).toBe(true)
    // 3. The split on screen is highlighted.
    await expect(shelfRow(first)).toHaveAttribute('aria-current', 'page')
    // The shelf belongs to no one: site stays in Tabs, the room stays under Chats.
    await expect(tabsRow(site)).toBeVisible()
    await expect(chatRow).toBeVisible()
    await orcaPage.screenshot({ path: '/tmp/forca-side-by-side-one.png' })

    // Something else: db alone, then notes put below it, a split one above the other.
    await tabsRow(db).click()
    await expect.poll(() => splitOnScreen(orcaPage, wt), T).toBeNull()
    await expect(shelfRow(first)).not.toHaveAttribute('aria-current', 'page', T)
    await putBesideAt(orcaPage, wt, notes, 'bottom')
    await expect(shelfRows).toHaveCount(2, T)
    await expect.poll(async () => (await savedSplits(orcaPage, wt)).length, T).toBe(2)
    const second = (await splitOnScreen(orcaPage, wt)) ?? ''
    expect(second).not.toBe(first)
    await expect(shelfRow(second).locator('[data-side-by-side-name]')).toHaveText(
      `${await rowName(db)} / ${await rowName(notes)}`,
      T
    )
    await expect(shelfRow(second)).toHaveAttribute('aria-current', 'page', T)
    await expect(shelfRow(first)).not.toHaveAttribute('aria-current', 'page')
    await orcaPage.screenshot({ path: '/tmp/forca-side-by-side-two.png' })

    // 4. A click on the first row brings that split back, as it was.
    await shelfRow(first).click()
    await expect.poll(() => splitOnScreen(orcaPage, wt), T).toBe(first)
    await expect(shelfRow(first)).toHaveAttribute('aria-current', 'page', T)
    await expect(shelfRow(second)).not.toHaveAttribute('aria-current', 'page')
    await expect(cards).toHaveCount(2, T)
    const sitePane = await groupOf(orcaPage, wt, site)
    const siteCard = cards.filter({
      has: orcaPage.locator(`[data-tab-group-body-id="${sitePane}"]`)
    })
    await expect(siteCard).toHaveCount(1, T)

    // 5. A click on a part's own row keeps the split; its card gets the cue and the cursor.
    await tabsRow(site).click()
    await expect(siteCard.locator('[data-split-cue]')).toHaveCount(1, T)
    expect(await splitOnScreen(orcaPage, wt)).toBe(first)
    await expect(cards).toHaveCount(2)
    await expect.poll(() => focusedPane(orcaPage, wt), T).toBe(sitePane)
    // The same for the room's own row, under Chats.
    const roomCard = cards.filter({
      hasNot: orcaPage.locator(`[data-tab-group-body-id="${sitePane}"]`)
    })
    await chatRow.getByText('Fix the checkout bug', { exact: true }).first().click()
    await expect(roomCard.locator('[data-split-cue]')).toHaveCount(1, T)
    expect(await splitOnScreen(orcaPage, wt)).toBe(first)
    await expect(cards).toHaveCount(2)

    // 6. "Unsplit" shows on hover. It removes the row and closes nothing.
    const before = await tabCount(orcaPage, wt)
    const unsplitSecond = shelfRow(second).locator('[data-side-by-side-unsplit]')
    await expect(unsplitSecond).toBeHidden()
    await shelfRow(second).hover()
    await expect(unsplitSecond).toBeVisible(T)
    await expect(unsplitSecond).toHaveText('Unsplit')
    await unsplitSecond.click()
    await expect(shelfRows).toHaveCount(1, T)
    await expect(shelfRow(second)).toHaveCount(0)
    expect(await tabCount(orcaPage, wt)).toBe(before)
    await expect(tabsRow(db)).toBeVisible()
    await expect(tabsRow(notes)).toBeVisible()
    // The split on screen was another one: it stays.
    expect(await splitOnScreen(orcaPage, wt)).toBe(first)

    // Unsplit the last one, on screen: the shelf goes and nothing closes.
    await shelfRow(first).hover()
    await shelfRow(first).locator('[data-side-by-side-unsplit]').click()
    await expect(shelf).toHaveCount(0, T)
    await expect(orcaPage.locator('[data-outside-split]')).toHaveCount(0, T)
    expect(await savedSplits(orcaPage, wt)).toEqual([])
    expect(await tabCount(orcaPage, wt)).toBe(before)
    await expect(tabsRow(site)).toBeVisible()
    await expect(chatRow).toBeVisible()
  } finally {
    close()
  }
})
