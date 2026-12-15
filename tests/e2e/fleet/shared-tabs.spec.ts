import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { makeChatRoom } from './chat-room-hook'
import {
  expectStripPage,
  guests,
  makeChat,
  openPage,
  pageTabId,
  roomPanes,
  servePages,
  type Chat
} from './chat-room-e2e-helpers'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { createTerminalTabFromMenu } from '../terminal/layout/terminal-tab-menu'
import { enableNativeChatSetting } from '../agents/session-fixtures/native-chat-transcript-fixture'

// Forca fork only (fleet/plans/shared-tabs.md, step 1): a page shared from room A shows in room B
// without reloading, first in the strip. "Give to this room" in B takes it out of A again.

type SavedOwners = {
  links?: Record<string, { chat?: string }>
  shared?: Record<string, { from?: string }>
}

function savedOwners(page: Page, worktreeId: string): Promise<SavedOwners> {
  return page.evaluate(
    (id) => JSON.parse(localStorage.getItem('forca.chatRooms.tabOwners.v1') ?? '{}')?.[id] ?? {},
    worktreeId
  )
}

async function pickFromTabMenu(page: Page, tab: Locator, item: string): Promise<void> {
  await tab.click({ button: 'right' })
  await page.getByRole('menuitem', { name: item }).click()
}

test('a shared page shows in every room, and giving it to one room takes it out of the others', async ({
  electronApp,
  orcaPage
}) => {
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  const hits = new Map<string, number>()
  const { server, base } = await servePages(hits)
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    await enableNativeChatSetting(orcaPage)
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    await createTerminalTabFromMenu(orcaPage)
    const chatB = await makeChat(orcaPage, worktreeId, 'b')
    await openPage(electronApp, worktreeId, chatA, `${base}/a1`)
    await openPage(electronApp, worktreeId, chatB, `${base}/b1`)
    await expect.poll(() => hits.get('/b1') ?? 0).toBe(1)

    const show = (chat: Chat) =>
      orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
    await show(chatA)
    await makeChatRoom(orcaPage, chatA.key)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatA.key}"]`)).toBeVisible()
    const { right } = await roomPanes(orcaPage, worktreeId)
    const strip = orcaPage.locator(`[data-tab-group-strip-id="${right}"]`)
    await show(chatB)
    await makeChatRoom(orcaPage, chatB.key)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatB.key}"]`)).toBeVisible()
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', false)

    // Room A shares its page.
    await show(chatA)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', true)
    const a1 = await pageTabId(orcaPage, worktreeId, 'Page A1')
    const a1Tab = strip.locator(`[data-tab-id="${a1}"]`)
    await pickFromTabMenu(orcaPage, a1Tab, 'Share with all rooms')
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).shared?.[a1]?.from)
      .toBe(chatA.key)
    expect((await savedOwners(orcaPage, worktreeId)).links?.[a1]).toBeUndefined()
    const pagesBefore = await guests(electronApp)

    // Room B shows it too, first in its strip, and the page did not load again.
    await show(chatB)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', true)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page B1', true)
    await expect(strip.locator('[data-tab-id]').first()).toHaveAttribute('data-tab-id', a1)
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step1-room-b.png' })
    expect(hits.get('/a1')).toBe(1)
    expect((await guests(electronApp))['/a1']).toBe(pagesBefore['/a1'])

    // Room B takes it: it leaves room A.
    await pickFromTabMenu(orcaPage, a1Tab, 'Give to this room')
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).links?.[a1]?.chat)
      .toBe(chatB.key)
    expect((await savedOwners(orcaPage, worktreeId)).shared?.[a1]).toBeUndefined()
    await show(chatA)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', false)
    await show(chatB)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', true)
    expect(hits.get('/a1')).toBe(1)
  } finally {
    server.close()
  }
})
