import { execFile } from 'node:child_process'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { makeChatRoom } from './chat-room-hook'
import { turnSpacesOn } from './spaces-e2e-setup'
import {
  guests,
  makeChat,
  makeChatFromOutside,
  openPage,
  pageTabId,
  roomPanes,
  servePages,
  type Chat,
  newTerminalTab,
  plainTerminals
} from './chat-room-e2e-setup'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { sendToTerminal } from '../terminal/layout/terminal-pane-operations'
import { getTerminalContentForPtyId } from '../terminal/lifecycle/terminal-pty-readiness'
import { enableNativeChatSetting } from '../agents/session-fixtures/native-chat-transcript-fixture'
import { closeSelectedRoomTab, roomTabRow, selectedRoomTab } from './room-tabs-e2e'

// Forca fork only (fleet/plans/shared-tabs.md, step 1): a page shared from room A shows in room B
// without reloading, first in its list. "Give to this room" in B takes it out of A again.
// Since fleet/plans/room-tree.md step 4 a room has no tab strip: its views are listed in its
// sidebar tree, which starts with a "Shared with all rooms" group, and each right-side pane draws a
// head with the view on screen.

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

/** A room's tree of views in the left sidebar. */
function roomTree(page: Page, chat: Chat): Locator {
  return page.locator(`[data-forca-space-chats] [data-chat-room-tree="${chat.key}"]`)
}

/** A view's row in a room's sidebar tree: one of the room's own, or one in its Shared group. */
function roomRow(page: Page, chat: Chat, tabId: string): Locator {
  return roomTree(page, chat).locator(`[data-chat-room-tree-row="${tabId}"]`)
}

function sharedGroup(page: Page, chat: Chat): Locator {
  return roomTree(page, chat).locator('[data-room-shared-group]')
}

/** The tab row of a room's right-side pane. */
function paneHead(page: Page, groupId: string): Locator {
  return roomTabRow(page, groupId)
}

/** Whether a room lists a page, as its own view or as a shared one. */
async function expectRoomPage(
  page: Page,
  chat: Chat,
  worktreeId: string,
  title: string,
  shown: boolean
): Promise<void> {
  await expect
    .poll(async () => {
      const id = await pageTabId(page, worktreeId, title)
      return id ? (await roomRow(page, chat, id).count()) > 0 : false
    })
    .toBe(shown)
}

/** Right-click a sidebar row and pick "Share with all rooms" or "Give to this room". */
async function pickFromRowMenu(page: Page, row: Locator, item: 'share' | 'give'): Promise<void> {
  await row.click({ button: 'right' })
  await page.locator(`[data-room-share-item="${item}"]`).click()
}

test('a shared page shows in every room, and giving it to one room takes it out of the others', async ({
  electronApp,
  orcaPage
}) => {
  // Why: each test starts chats and rooms in the real app and waits on pages and terminals.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  const hits = new Map<string, number>()
  const { server, base } = await servePages(hits)
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    await enableNativeChatSetting(orcaPage)
    // The room tree lives in the spaces sidebar.
    await turnSpacesOn(orcaPage)
    // A chat is a room at once, and a terminal made while a room is on screen is that room's tab.
    // Chat A starts in a new terminal, so the first terminal stays outside room A, owned by no
    // chat; it becomes chat B.
    const [first] = await plainTerminals(orcaPage, worktreeId)
    await newTerminalTab(orcaPage)
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    const chatB = await makeChatFromOutside(orcaPage, worktreeId, first ?? '', 'b')
    await openPage(electronApp, worktreeId, chatA, `${base}/a1`)
    await openPage(electronApp, worktreeId, chatB, `${base}/b1`)
    await expect.poll(() => hits.get('/b1') ?? 0).toBe(1)

    const show = (chat: Chat) =>
      orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
    await show(chatA)
    await makeChatRoom(orcaPage, chatA.key)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatA.key}"]`)).toBeVisible()
    await show(chatB)
    await makeChatRoom(orcaPage, chatB.key)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatB.key}"]`)).toBeVisible()
    await expectRoomPage(orcaPage, chatB, worktreeId, 'Page A1', false)

    // Room A shares its page from its sidebar row's menu.
    await show(chatA)
    await expectRoomPage(orcaPage, chatA, worktreeId, 'Page A1', true)
    const a1 = await pageTabId(orcaPage, worktreeId, 'Page A1')
    await pickFromRowMenu(orcaPage, roomRow(orcaPage, chatA, a1), 'share')
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).shared?.[a1]?.from)
      .toBe(chatA.key)
    expect((await savedOwners(orcaPage, worktreeId)).links?.[a1]).toBeUndefined()
    // The rooms' Shared group lists it, so the Tabs list (views outside any room) does not.
    await expect(orcaPage.locator(`[data-forca-workspace-open-tab="${a1}"]`)).toHaveCount(0)
    const pagesBefore = await guests(electronApp)

    // Room B shows it too, first in its tree (in the Shared group), and the page did not load again.
    await show(chatB)
    await expectRoomPage(orcaPage, chatB, worktreeId, 'Page A1', true)
    await expectRoomPage(orcaPage, chatB, worktreeId, 'Page B1', true)
    await expect(
      sharedGroup(orcaPage, chatB).locator(`[data-chat-room-tree-row="${a1}"]`)
    ).toBeVisible()
    await expect(
      roomTree(orcaPage, chatB).locator('[data-chat-room-tree-row]').first()
    ).toHaveAttribute('data-chat-room-tree-row', a1)
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step1-room-b.png' })
    expect(hits.get('/a1')).toBe(1)
    expect((await guests(electronApp))['/a1']).toBe(pagesBefore['/a1'])

    // Room B takes it: it leaves room A.
    await pickFromRowMenu(orcaPage, roomRow(orcaPage, chatB, a1), 'give')
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).links?.[a1]?.chat)
      .toBe(chatB.key)
    expect((await savedOwners(orcaPage, worktreeId)).shared?.[a1]).toBeUndefined()
    await show(chatA)
    await expectRoomPage(orcaPage, chatA, worktreeId, 'Page A1', false)
    await show(chatB)
    await expectRoomPage(orcaPage, chatB, worktreeId, 'Page A1', true)
    await expect(sharedGroup(orcaPage, chatB)).toHaveCount(0)
    expect(hits.get('/a1')).toBe(1)
  } finally {
    server.close()
  }
})

// Step 2: the "Shared with all rooms" group at the top of the room's sidebar tree. It shows once
// something is shared, a shared tab carries a small mark in the tab row, a line above the content
// says the view is shared, its header folds it to a count, and closing a shared page (✕ in the
// pane's head) says "Closed in all rooms" with an Undo that brings it back shared.
test('the Shared group draws, folds, shared tabs carry a mark, and closing one can be undone', async ({
  electronApp,
  orcaPage
}) => {
  // Why: each test starts chats and rooms in the real app and waits on pages and terminals.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  const hits = new Map<string, number>()
  const { server, base } = await servePages(hits)
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    await enableNativeChatSetting(orcaPage)
    // The room tree lives in the spaces sidebar.
    await turnSpacesOn(orcaPage)
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    for (const name of ['a1', 'a2', 'a3', 'a4']) {
      await openPage(electronApp, worktreeId, chatA, `${base}/${name}`)
    }
    await expect.poll(() => hits.get('/a4') ?? 0).toBe(1)
    await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chatA.tabId)
    await makeChatRoom(orcaPage, chatA.key)
    const { right } = await roomPanes(orcaPage, worktreeId)
    const head = paneHead(orcaPage, right)
    const tree = roomTree(orcaPage, chatA)
    const group = sharedGroup(orcaPage, chatA)
    const groupHead = group.locator('[data-room-shared-group-head]')
    const sharedRows = group.locator('[data-chat-room-tree-row]')
    const line = orcaPage.locator('[data-shared-tab-line]')

    // Empty: the room's tree has no Shared group yet.
    await expect(tree).toBeVisible()
    await expect(group).toHaveCount(0)
    await tree.screenshot({ path: '/tmp/forca-shared-step2-empty.png' })

    // One shared page: it moves into the Shared group at the top of the tree, and its content says
    // it is shared.
    const ids: string[] = []
    for (const title of ['Page A1', 'Page A2', 'Page A3']) {
      ids.push(await pageTabId(orcaPage, worktreeId, title))
    }
    await pickFromRowMenu(orcaPage, roomRow(orcaPage, chatA, ids[0]), 'share')
    await expect(sharedRows).toHaveCount(1)
    await expect(sharedRows.first()).toHaveAttribute('data-chat-room-tree-row', ids[0])
    await expect(groupHead).toHaveAttribute('aria-expanded', 'true')
    await expect(groupHead).toContainText('1')
    await roomRow(orcaPage, chatA, ids[0]).click()
    await expect(selectedRoomTab(head, ids[0])).toBeVisible()
    await expect(line).toBeVisible()
    await expect(line).toContainText('Shared with')
    // The tab row has no shared section: the shared tab sits in the row with a small mark.
    await expect(orcaPage.locator('[data-room-shared-head]')).toHaveCount(0)
    await expect(
      orcaPage.locator(`[data-tab-group-strip-id="${right}"] [data-room-shared]`)
    ).toHaveCount(1)
    await tree.screenshot({ path: '/tmp/forca-shared-step2-one.png' })

    // Three shared pages.
    for (const id of ids.slice(1)) {
      await pickFromRowMenu(orcaPage, roomRow(orcaPage, chatA, id), 'share')
    }
    await expect(sharedRows).toHaveCount(3)
    await expect(groupHead).toContainText('3')
    await tree.screenshot({ path: '/tmp/forca-shared-step2-three.png' })
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step2-window.png' })

    // Fold to a count: the shared rows leave the tree; the room's own page stays listed.
    const a4 = await pageTabId(orcaPage, worktreeId, 'Page A4')
    await roomRow(orcaPage, chatA, a4).click()
    await expect(selectedRoomTab(head, a4)).toBeVisible()
    await expect(line).toBeHidden()
    await groupHead.click()
    await expect(groupHead).toHaveAttribute('aria-expanded', 'false')
    await expect(groupHead).toContainText('3')
    await expect(sharedRows).toHaveCount(0)
    await expect(roomRow(orcaPage, chatA, a4)).toBeVisible()
    await tree.screenshot({ path: '/tmp/forca-shared-step2-folded.png' })
    await groupHead.click()
    await expect(groupHead).toHaveAttribute('aria-expanded', 'true')
    await expect(sharedRows).toHaveCount(3)

    // Closing a shared page from the pane's head says so, and Undo brings it back shared.
    await roomRow(orcaPage, chatA, ids[0]).click()
    await closeSelectedRoomTab(head)
    await expectRoomPage(orcaPage, chatA, worktreeId, 'Page A1', false)
    const toast = orcaPage.locator('[data-sonner-toast]', { hasText: 'Closed in all rooms' })
    await expect(toast).toBeVisible()
    await toast.getByRole('button', { name: 'Undo' }).click()
    await expectRoomPage(orcaPage, chatA, worktreeId, 'Page A1', true)
    const reopened = await pageTabId(orcaPage, worktreeId, 'Page A1')
    await expect
      .poll(async () =>
        Object.hasOwn((await savedOwners(orcaPage, worktreeId)).shared ?? {}, reopened)
      )
      .toBe(true)
    await expect(sharedRows).toHaveCount(3)
  } finally {
    server.close()
  }
})

/** Drags a sidebar row with the mouse. The target is found once the drag has started, since the
 *  Shared group only shows up while one of the room's own rows is on the move. */
async function dragRow(
  page: Page,
  from: Locator,
  to: Locator,
  beforeDrop?: () => Promise<void>
): Promise<void> {
  const a = await from.boundingBox()
  if (!a) {
    throw new Error('Row is not laid out')
  }
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(a.x + a.width / 2 + 4, a.y + a.height / 2 + 6, { steps: 5 })
  await expect(to).toBeVisible()
  const b = await to.boundingBox()
  if (!b) {
    throw new Error('Drop target is not laid out')
  }
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 20 })
  await beforeDrop?.()
  await page.mouse.up()
}

// Step 3: drag a room's sidebar row onto the Shared group to share it, and drag a shared row onto
// a room's own rows to give it to that room.
test('dragging a sidebar row onto the Shared group shares it, and dragging it out gives it to the room', async ({
  electronApp,
  orcaPage
}) => {
  // Why: each test starts chats and rooms in the real app and waits on pages and terminals.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  const hits = new Map<string, number>()
  const { server, base } = await servePages(hits)
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    await enableNativeChatSetting(orcaPage)
    // The room tree lives in the spaces sidebar.
    await turnSpacesOn(orcaPage)
    // A chat is a room at once, and a terminal made while a room is on screen is that room's tab.
    // Chat A starts in a new terminal, so the first terminal stays outside room A, owned by no
    // chat; it becomes chat B.
    const [first] = await plainTerminals(orcaPage, worktreeId)
    await newTerminalTab(orcaPage)
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    const chatB = await makeChatFromOutside(orcaPage, worktreeId, first ?? '', 'b')
    await openPage(electronApp, worktreeId, chatA, `${base}/a1`)
    await openPage(electronApp, worktreeId, chatA, `${base}/a2`)
    await openPage(electronApp, worktreeId, chatB, `${base}/b1`)
    await expect.poll(() => hits.get('/b1') ?? 0).toBe(1)

    const show = (chat: Chat) =>
      orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
    await show(chatA)
    await makeChatRoom(orcaPage, chatA.key)
    // Why: an agent still driving room B's page can pull focus back to it, so switch until A shows.
    await expect(async () => {
      await show(chatA)
      await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatA.key}"]`)).toBeVisible({
        timeout: 2000
      })
    }).toPass({ timeout: 15_000 })
    await makeChatRoom(orcaPage, chatB.key)
    // Why: an agent still driving room A's page can pull focus back to it, so switch until B shows.
    await expect(async () => {
      await show(chatB)
      await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatB.key}"]`)).toBeVisible({
        timeout: 2000
      })
    }).toPass({ timeout: 15_000 })

    // Room A: nothing is shared yet, so the Shared group shows only once A2's row is dragged.
    await show(chatA)
    await expectRoomPage(orcaPage, chatA, worktreeId, 'Page A2', true)
    const a2 = await pageTabId(orcaPage, worktreeId, 'Page A2')
    const groupA = sharedGroup(orcaPage, chatA)
    await expect(groupA).toHaveCount(0)
    await dragRow(orcaPage, roomRow(orcaPage, chatA, a2), groupA, async () => {
      await expect(groupA).toHaveAttribute('data-drag-active', '')
      await expect(groupA.locator('[data-room-shared-group-head]')).toContainText('Drop to share')
      const box = await roomTree(orcaPage, chatA).boundingBox()
      await orcaPage.screenshot({
        path: '/tmp/forca-shared-step3-drag.png',
        clip: {
          x: Math.max(0, (box?.x ?? 0) - 20),
          y: Math.max(0, (box?.y ?? 0) - 20),
          width: 360,
          height: (box?.height ?? 200) + 40
        }
      })
    })
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).shared?.[a2]?.from)
      .toBe(chatA.key)
    await expect(groupA).not.toHaveAttribute('data-drag-active', '')
    await expect(groupA.locator(`[data-chat-room-tree-row="${a2}"]`)).toBeVisible()
    await expect(
      orcaPage.locator('[data-sonner-toast]', { hasText: 'Shared with all rooms' })
    ).toBeVisible()

    // Room B has it, first in its tree, and it did not load again.
    await show(chatB)
    await expectRoomPage(orcaPage, chatB, worktreeId, 'Page A2', true)
    const groupB = sharedGroup(orcaPage, chatB)
    await expect(groupB.locator('[data-chat-room-tree-row]')).toHaveCount(1)
    await expect(
      roomTree(orcaPage, chatB).locator('[data-chat-room-tree-row]').first()
    ).toHaveAttribute('data-chat-room-tree-row', a2)
    expect(hits.get('/a2')).toBe(1)

    // Room B drags it onto its own page B1: it now belongs to room B and leaves room A.
    const b1 = await pageTabId(orcaPage, worktreeId, 'Page B1')
    await dragRow(
      orcaPage,
      groupB.locator(`[data-chat-room-tree-row="${a2}"]`),
      roomRow(orcaPage, chatB, b1)
    )
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).links?.[a2]?.chat)
      .toBe(chatB.key)
    await expect(
      orcaPage.locator('[data-sonner-toast]', { hasText: 'Now only in this room' })
    ).toBeVisible()
    await expect(groupB).toHaveCount(0)
    await expectRoomPage(orcaPage, chatB, worktreeId, 'Page A2', true)
    await show(chatA)
    await expectRoomPage(orcaPage, chatA, worktreeId, 'Page A2', false)
    expect(hits.get('/a2')).toBe(1)
  } finally {
    server.close()
  }
})

const run = promisify(execFile)

function field(value: unknown, key: string): string {
  if (typeof value !== 'object' || value === null) {
    return ''
  }
  const found: unknown = Reflect.get(value, key)
  return typeof found === 'string' ? found : ''
}

/** The handle `orca terminal list --json` gives the terminal in this tab, or ''. */
function handleForTab(output: string, tabId: string): string {
  const parsed: unknown = JSON.parse(output)
  const result: unknown =
    typeof parsed === 'object' && parsed ? Reflect.get(parsed, 'result') : null
  const terminals: unknown =
    typeof result === 'object' && result ? Reflect.get(result, 'terminals') : null
  if (!Array.isArray(terminals)) {
    return ''
  }
  const terminal: unknown = terminals.find((item: unknown) => field(item, 'tabId') === tabId)
  return field(terminal, 'handle')
}

/** Runs the built `orca` CLI against this test's app, as an agent would. */
async function orcaCli(
  userDataPath: string,
  args: string[]
): Promise<{ ok: boolean; output: string }> {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
  )
  try {
    const { stdout, stderr } = await run(
      process.execPath,
      [path.join(process.cwd(), 'out', 'cli', 'index.js'), ...args],
      { env: { ...env, ORCA_USER_DATA_PATH: userDataPath } }
    )
    return { ok: true, output: `${stdout}${stderr}` }
  } catch (error: unknown) {
    // execFile rejects with the output on the error when the CLI exits non-zero.
    return {
      ok: false,
      output: ['stdout', 'stderr', 'message'].map((key) => field(error, key)).join('')
    }
  }
}

// Step 4: agents may only read a terminal shared with every room. `orca terminal send` is refused
// with a clear message until the person turns on "Agents can type" above the terminal.
test('agents can only read a shared terminal until the person lets them type', async ({
  electronApp,
  orcaPage
}) => {
  // Why: each test starts chats and rooms in the real app and waits on pages and terminals.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
  await enableNativeChatSetting(orcaPage)
  // The room tree lives in the spaces sidebar.
  await turnSpacesOn(orcaPage)
  const chatA = await makeChat(orcaPage, worktreeId, 'a')
  await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chatA.tabId)
  await makeChatRoom(orcaPage, chatA.key)
  const { right } = await roomPanes(orcaPage, worktreeId)
  const head = paneHead(orcaPage, right)
  // A new terminal from the room header's "+" lands in the room's right pane.
  const terminalsBefore = await orcaPage.evaluate(
    (id) => window.__store?.getState().unifiedTabsByWorktree[id]?.map((tab) => tab.id) ?? [],
    worktreeId
  )
  // The room has no tabs yet, so its chat draws alone; the room header's "+" opens one.
  await orcaPage.locator(`[data-chat-room-add="${chatA.key}"]`).click()
  await orcaPage.getByRole('menuitem', { name: 'New terminal', exact: true }).click()
  let terminalTabId = ''
  await expect
    .poll(async () => {
      terminalTabId = await orcaPage.evaluate(
        ({ id, before }) =>
          window.__store
            ?.getState()
            .unifiedTabsByWorktree[id]?.find(
              (tab) => tab.contentType === 'terminal' && !before.includes(tab.id)
            )?.id ?? '',
        { id: worktreeId, before: terminalsBefore }
      )
      return terminalTabId
    })
    .not.toBe('')
  await expect.poll(() => groupOfTab(orcaPage, worktreeId, terminalTabId)).toBe(right)
  await expect(selectedRoomTab(head, terminalTabId)).toBeVisible()
  const terminalRow = roomRow(orcaPage, chatA, terminalTabId)
  await expect(terminalRow).toBeVisible()

  await pickFromRowMenu(orcaPage, terminalRow, 'share')
  await expect
    .poll(async () =>
      Object.hasOwn((await savedOwners(orcaPage, worktreeId)).shared ?? {}, terminalTabId)
    )
    .toBe(true)
  await sharedGroup(orcaPage, chatA).locator(`[data-chat-room-tree-row="${terminalTabId}"]`).click()
  await expect(selectedRoomTab(head, terminalTabId)).toBeVisible()
  const line = orcaPage.locator('[data-shared-tab-line]')
  const agentsSwitch = line.getByRole('switch', { name: 'Agents can type' })
  await expect(agentsSwitch).toHaveAttribute('aria-checked', 'false')

  const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
  let handle = ''
  await expect
    .poll(async () => {
      const listed = await orcaCli(userDataPath, ['terminal', 'list', '--json'])
      handle = listed.ok ? handleForTab(listed.output, terminalTabId) : ''
      return handle
    })
    .not.toBe('')

  const send = () =>
    orcaCli(userDataPath, [
      'terminal',
      'send',
      '--terminal',
      handle,
      '--text',
      'echo shared-guard-$((6*7))',
      '--enter',
      '--json'
    ])
  const refused = await send()
  expect(refused.ok).toBe(false)
  expect(refused.output).toContain('This terminal is shared with every room')
  expect(refused.output).toContain("turn on 'Agents can type'")

  // The person turns on "Agents can type": the same send now works.
  await agentsSwitch.click()
  await expect(agentsSwitch).toHaveAttribute('aria-checked', 'true')
  await line.screenshot({ path: '/tmp/forca-shared-step4-line.png' })
  await expect.poll(async () => (await send()).ok, { timeout: 10_000 }).toBe(true)

  // Closing it asks first, since it closes in every room (rooms-simplify.md, journey 9).
  const closeRow = sharedGroup(orcaPage, chatA).locator(
    `[data-chat-room-tree-close="${terminalTabId}"]`
  )
  const ask = orcaPage.locator('[data-sonner-toast]', {
    hasText: 'Close this shared terminal in all rooms?'
  })
  await sharedGroup(orcaPage, chatA).locator(`[data-chat-room-tree-row="${terminalTabId}"]`).hover()
  await closeRow.click()
  await expect(ask).toBeVisible()
  await ask.getByRole('button', { name: 'Keep it' }).click()
  await expect.poll(() => groupOfTab(orcaPage, worktreeId, terminalTabId)).toBe(right)
  // ⌘W in the focused terminal asks the same way: it does not close it in every room at once.
  await orcaPage.locator('.xterm-helper-textarea:visible').last().focus()
  await orcaPage.keyboard.press('Meta+w')
  await expect(ask.last()).toBeVisible()
  await ask.last().getByRole('button', { name: 'Keep it' }).click()
  await expect.poll(() => groupOfTab(orcaPage, worktreeId, terminalTabId)).toBe(right)
  await sharedGroup(orcaPage, chatA).locator(`[data-chat-room-tree-row="${terminalTabId}"]`).hover()
  await closeRow.click()
  // The first ask may still be fading out: the new one is the last.
  await ask.last().getByRole('button', { name: 'Close in all rooms' }).click()
  await expect.poll(() => groupOfTab(orcaPage, worktreeId, terminalTabId)).toBeNull()
})

function groupOfTab(page: Page, worktreeId: string, tabId: string): Promise<string | null> {
  return page.evaluate(
    ({ worktreeId, tabId }) =>
      window.__store?.getState().unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.id === tabId)
        ?.groupId ?? null,
    { worktreeId, tabId }
  )
}

// Step 5: the room's right side split down. Each pane shows only the room's own tabs and the
// shared ones, and when a pane goes away its tabs move to the one beside it.
// (rooms-simplify.md step 7: room B draws a part only once it holds a tab room B shows.)
test('a split room pane shows only its room’s tabs, and closing it keeps them', async ({
  electronApp,
  orcaPage
}) => {
  // Why: each test starts chats and rooms in the real app and waits on pages and terminals.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  const hits = new Map<string, number>()
  const { server, base } = await servePages(hits)
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    await enableNativeChatSetting(orcaPage)
    // The room tree lives in the spaces sidebar.
    await turnSpacesOn(orcaPage)
    // A chat is a room at once, and a terminal made while a room is on screen is that room's tab.
    // Chat A starts in a new terminal, so the first terminal stays outside room A, owned by no
    // chat; it becomes chat B.
    const [first] = await plainTerminals(orcaPage, worktreeId)
    await newTerminalTab(orcaPage)
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    const chatB = await makeChatFromOutside(orcaPage, worktreeId, first ?? '', 'b')
    await openPage(electronApp, worktreeId, chatA, `${base}/a1`)
    await openPage(electronApp, worktreeId, chatA, `${base}/a2`)
    await openPage(electronApp, worktreeId, chatB, `${base}/b1`)
    await expect.poll(() => hits.get('/b1') ?? 0).toBe(1)

    const show = (chat: Chat) =>
      orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
    await show(chatA)
    await makeChatRoom(orcaPage, chatA.key)
    const { right } = await roomPanes(orcaPage, worktreeId)
    await show(chatB)
    await makeChatRoom(orcaPage, chatB.key)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatB.key}"]`)).toBeVisible()

    // Room A splits its right side down and drags A2 into the bottom pane.
    await show(chatA)
    const bottom = await orcaPage.evaluate(
      ({ worktreeId, right }) =>
        window.__store?.getState().createEmptySplitGroup(worktreeId, right, 'down') ?? null,
      { worktreeId, right }
    )
    expect(bottom).toBeTruthy()
    const top = paneHead(orcaPage, right)
    const below = paneHead(orcaPage, bottom ?? '')
    await expect(below).toBeVisible()
    await expectRoomPage(orcaPage, chatA, worktreeId, 'Page A2', true)
    const a2 = await pageTabId(orcaPage, worktreeId, 'Page A2')
    // Why: with no tab strip in a room there is no tab to drag between its panes, so A2 moves the
    // way a strip tab dropped on the middle of the bottom pane's body did.
    await orcaPage.evaluate(
      ({ a2, bottom }) => window.__store?.getState().dropUnifiedTab(a2, { groupId: bottom ?? '' }),
      { a2, bottom }
    )
    await expect.poll(() => groupOfTab(orcaPage, worktreeId, a2)).toBe(bottom)
    await expect(selectedRoomTab(below, a2)).toBeVisible()

    // Room B does not draw the part: it holds only room A's tab.
    await show(chatB)
    await expect(below).toHaveCount(0)
    await expectRoomPage(orcaPage, chatB, worktreeId, 'Page B1', true)
    await expectRoomPage(orcaPage, chatB, worktreeId, 'Page A2', false)
    await expect(selectedRoomTab(top, a2)).toHaveCount(0)

    // Back in room A, it shares A2 (shown in the bottom pane) from its sidebar row.
    await show(chatA)
    await expect(selectedRoomTab(below, a2)).toBeVisible()
    await pickFromRowMenu(orcaPage, roomRow(orcaPage, chatA, a2), 'share')
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).shared?.[a2]?.from)
      .toBe(chatA.key)

    // The bottom pane goes away and A2 moves up instead of closing; the page does not load again.
    // Why: a room pane's head has no "Close split pane" (the strip's pane menu held it), so A2 is
    // moved back up, which empties and removes the bottom pane.
    await orcaPage.evaluate(
      ({ a2, right }) => window.__store?.getState().dropUnifiedTab(a2, { groupId: right }),
      { a2, right }
    )
    await expect.poll(() => groupOfTab(orcaPage, worktreeId, a2)).toBe(right)
    await expect(below).toHaveCount(0)
    await expect(selectedRoomTab(top, a2)).toBeVisible()
    // Still shared, so it leads room A's tree in the Shared group.
    await expect(
      roomTree(orcaPage, chatA).locator('[data-chat-room-tree-row]').first()
    ).toHaveAttribute('data-chat-room-tree-row', a2)
    await expect(sharedGroup(orcaPage, chatA).locator('[data-chat-room-tree-row]')).toHaveCount(1)
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step5-closed.png' })

    // Room B sees the shared page too.
    await show(chatB)
    await expectRoomPage(orcaPage, chatB, worktreeId, 'Page A2', true)
    await expect(sharedGroup(orcaPage, chatB).locator('[data-chat-room-tree-row]')).toHaveCount(1)
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step5-room-b.png' })
    expect(hits.get('/a2')).toBe(1)
  } finally {
    server.close()
  }
})

function lowerHidden(page: Page, chat: string): Promise<boolean> {
  return page.evaluate(
    (key) =>
      JSON.parse(localStorage.getItem('forca.chatRooms.rooms.v1') ?? '{}')?.rooms?.[key]
        ?.lowerHidden === true,
    chat
  )
}

function terminalInGroup(page: Page, worktreeId: string, groupId: string): Promise<string | null> {
  return page.evaluate(
    ({ worktreeId, groupId }) =>
      window.__store
        ?.getState()
        .unifiedTabsByWorktree[worktreeId]?.find(
          (tab) => tab.groupId === groupId && tab.contentType === 'terminal'
        )?.id ?? null,
    { worktreeId, groupId }
  )
}

function groupIds(page: Page, worktreeId: string): Promise<string[]> {
  return page.evaluate(
    (id) => (window.__store?.getState().groupsByWorktree[id] ?? []).map((group) => group.id),
    worktreeId
  )
}

/** "Add bottom pane" from the room's ⋯ menu: the new part's id, once its terminal is there. */
async function addBottomPane(page: Page, chat: Chat, worktreeId: string): Promise<string> {
  const before = await groupIds(page, worktreeId)
  await page.locator(`[data-chat-room-menu="${chat.key}"]`).click()
  await page.getByRole('menuitem', { name: 'Add bottom pane' }).click()
  const made = async (): Promise<string> =>
    (await groupIds(page, worktreeId)).find((id) => !before.includes(id)) ?? ''
  await expect.poll(made).not.toBe('')
  const bottom = await made()
  await expect.poll(() => terminalInGroup(page, worktreeId, bottom)).toBeTruthy()
  return bottom
}

// "Add bottom pane" in the room's ⋯ menu makes a part below with a terminal, and ⌘J hides and
// shows it for this room. The terminal keeps running while hidden. (rooms-simplify.md step 7: the
// bottom pane is a normal part; the hide is saved in the room's own entry.)
test('the room bottom pane: added from the ⋯ menu, shared, and hidden with ⌘J', async ({
  electronApp,
  orcaPage
}) => {
  // Why: each test starts chats and rooms in the real app and waits on pages and terminals.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  const hits = new Map<string, number>()
  const { server, base } = await servePages(hits)
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    await enableNativeChatSetting(orcaPage)
    // The room tree lives in the spaces sidebar.
    await turnSpacesOn(orcaPage)
    // A chat is a room at once, and a terminal made while a room is on screen is that room's tab.
    // Chat A starts in a new terminal, so the first terminal stays outside room A, owned by no
    // chat; it becomes chat B.
    const [first] = await plainTerminals(orcaPage, worktreeId)
    await newTerminalTab(orcaPage)
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    const chatB = await makeChatFromOutside(orcaPage, worktreeId, first ?? '', 'b')
    await openPage(electronApp, worktreeId, chatA, `${base}/a1`)
    await openPage(electronApp, worktreeId, chatB, `${base}/b1`)
    await expect.poll(() => hits.get('/b1') ?? 0).toBe(1)

    const show = (chat: Chat) =>
      orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
    await show(chatA)
    await makeChatRoom(orcaPage, chatA.key)
    const { right } = await roomPanes(orcaPage, worktreeId)
    await show(chatB)
    await makeChatRoom(orcaPage, chatB.key)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatB.key}"]`)).toBeVisible()

    // Room A adds a bottom pane from its ⋯ menu: a terminal opens there, below the room's page.
    await show(chatA)
    const bottom = await addBottomPane(orcaPage, chatA, worktreeId)
    const below = paneHead(orcaPage, bottom)
    const top = paneHead(orcaPage, right)
    await expect(below).toBeVisible()
    const dev = (await terminalInGroup(orcaPage, worktreeId, bottom)) ?? ''
    const topBox = await top.boundingBox()
    const belowBox = await below.boundingBox()
    // The pane above keeps most of the height.
    expect((belowBox?.y ?? 0) - (topBox?.y ?? 0)).toBeGreaterThan(
      ((orcaPage.viewportSize()?.height ?? 0) - (topBox?.y ?? 0)) * 0.55
    )

    // Room A shares the dev server terminal from its sidebar row.
    await expect(selectedRoomTab(below, dev)).toBeVisible()
    await pickFromRowMenu(orcaPage, roomRow(orcaPage, chatA, dev), 'share')
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).shared?.[dev]?.from)
      .toBe(chatA.key)
    const ptyBefore = await orcaPage.evaluate(
      (id) => window.__store?.getState().ptyIdsByTabId[id],
      dev
    )

    // ⌘J hides it, and ⌘J again brings it back.
    await orcaPage.keyboard.press('Meta+J')
    await expect(below).toHaveCount(0)
    await expect.poll(() => lowerHidden(orcaPage, chatA.key)).toBe(true)
    await expect(top).toBeVisible()
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step6-folded.png' })
    // Hidden in room A only: room B draws the part with the shared terminal.
    await show(chatB)
    await expect(selectedRoomTab(below, dev)).toBeVisible()
    await show(chatA)
    await expect(below).toHaveCount(0)
    await orcaPage.getByText('Room a is ready.').click()
    await orcaPage.keyboard.press('Meta+J')
    await expect(selectedRoomTab(below, dev)).toBeVisible()
    // The terminal kept running while hidden: same process.
    expect(
      await orcaPage.evaluate((id) => window.__store?.getState().ptyIdsByTabId[id], dev)
    ).toEqual(ptyBefore)

    // The ⋯ menu says what the pane does next, and hides it like ⌘J. The chat header shows its
    // buttons while the chat pane is the active one, so the person clicks the chat first.
    await orcaPage.getByText('Room a is ready.').click()
    await orcaPage.locator(`[data-chat-room-menu="${chatA.key}"]`).click()
    await orcaPage.getByRole('menuitem', { name: 'Hide bottom pane' }).click()
    await expect(below).toHaveCount(0)
    await orcaPage.locator(`[data-chat-room-menu="${chatA.key}"]`).click()
    await orcaPage.getByRole('menuitem', { name: 'Show bottom pane' }).click()
    await expect(below).toBeVisible()
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step6-room-a.png' })
  } finally {
    server.close()
  }
})

// rooms-simplify.md step 7 (inconsistency 6): a room draws a part only if it holds a tab the room
// shows. A shared dev server terminal in room A's bottom part shows there in every room, in the
// same place: nothing moves. A part with only room B's terminal shows in room B alone.
test('a part with a shared terminal shows in every room, and a room’s own part only in it', async ({
  electronApp,
  orcaPage
}) => {
  // Why: each test starts chats and rooms in the real app and waits on pages and terminals.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  const hits = new Map<string, number>()
  const { server, base } = await servePages(hits)
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    await enableNativeChatSetting(orcaPage)
    // The room tree lives in the spaces sidebar.
    await turnSpacesOn(orcaPage)
    // A chat is a room at once, and a terminal made while a room is on screen is that room's tab.
    // Chat A starts in a new terminal, so the first terminal stays outside room A, owned by no
    // chat; it becomes chat B.
    const [first] = await plainTerminals(orcaPage, worktreeId)
    await newTerminalTab(orcaPage)
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    const chatB = await makeChatFromOutside(orcaPage, worktreeId, first ?? '', 'b')
    await openPage(electronApp, worktreeId, chatA, `${base}/a1`)
    await openPage(electronApp, worktreeId, chatB, `${base}/b1`)
    await expect.poll(() => hits.get('/b1') ?? 0).toBe(1)

    const show = (chat: Chat) =>
      orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
    await show(chatA)
    await makeChatRoom(orcaPage, chatA.key)
    const { right } = await roomPanes(orcaPage, worktreeId)
    const top = paneHead(orcaPage, right)
    await show(chatB)
    await makeChatRoom(orcaPage, chatB.key)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatB.key}"]`)).toBeVisible()

    // Room A: a bottom pane with the dev server, not shared yet: room B leaves it out.
    await show(chatA)
    const bottomA = await addBottomPane(orcaPage, chatA, worktreeId)
    const belowA = paneHead(orcaPage, bottomA)
    const dev = (await terminalInGroup(orcaPage, worktreeId, bottomA)) ?? ''
    const ptyId = async (): Promise<string> =>
      String(
        (await orcaPage.evaluate((id) => window.__store?.getState().ptyIdsByTabId[id]?.[0], dev)) ??
          ''
      )
    await expect.poll(ptyId).not.toBe('')
    const pty = await ptyId()
    await sendToTerminal(orcaPage, pty, 'echo dev-server-77\r')
    await expect
      .poll(() => getTerminalContentForPtyId(orcaPage, pty, 4000))
      .toContain('dev-server-77')
    await show(chatB)
    await expect(belowA).toHaveCount(0)
    await expect(top).toBeVisible()

    // Shared with every room, room B draws that part too, below its page, and the terminal stays.
    await show(chatA)
    await expect(selectedRoomTab(belowA, dev)).toBeVisible()
    await pickFromRowMenu(orcaPage, roomRow(orcaPage, chatA, dev), 'share')
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).shared?.[dev]?.from)
      .toBe(chatA.key)
    const pagesBefore = await guests(electronApp)
    await show(chatB)
    await expect(selectedRoomTab(belowA, dev)).toBeVisible()
    expect(await groupOfTab(orcaPage, worktreeId, dev)).toBe(bottomA)
    const belowBox = await belowA.boundingBox()
    const topBox = await top.boundingBox()
    // Part sizes are the workspace's: the page above keeps most of the height here too.
    expect((belowBox?.y ?? 0) - (topBox?.y ?? 0)).toBeGreaterThan(300)
    await expect
      .poll(() => getTerminalContentForPtyId(orcaPage, pty, 4000))
      .toContain('dev-server-77')
    expect(await ptyId()).toBe(pty)
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step7-room-b.png' })

    // Room B's ⋯ menu now hides that part as its bottom pane, instead of adding another.
    await orcaPage.getByText('Room b is ready.').click()
    await orcaPage.locator(`[data-chat-room-menu="${chatB.key}"]`).click()
    await expect(orcaPage.getByRole('menuitem', { name: 'Hide bottom pane' })).toBeVisible()
    await orcaPage.keyboard.press('Escape')

    // Nothing moved and no page loaded again through all of it.
    expect(await groupOfTab(orcaPage, worktreeId, dev)).toBe(bottomA)
    expect(await ptyId()).toBe(pty)
    expect(await guests(electronApp)).toEqual(pagesBefore)
    expect(hits.get('/a1')).toBe(1)
    expect(hits.get('/b1')).toBe(1)
  } finally {
    server.close()
  }
})

// rooms-simplify.md step 1 (journeys 4 and 7): each room keeps its own saved entry. Room A's
// hidden tabs stay A's: room B shows its own, and A comes back hidden. A Shared tab selected in a
// room is still selected when the person comes back to it.
test('a room comes back as it was left: hidden or not, on the same shared tab', async ({
  electronApp,
  orcaPage
}) => {
  // Why: each test starts chats and rooms in the real app and waits on pages and terminals.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  const hits = new Map<string, number>()
  const { server, base } = await servePages(hits)
  try {
    const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
    await enableNativeChatSetting(orcaPage)
    await turnSpacesOn(orcaPage)
    // A chat is a room at once, and a terminal made while a room is on screen is that room's tab.
    // Chat A starts in a new terminal, so the first terminal stays outside room A, owned by no
    // chat; it becomes chat B.
    const [first] = await plainTerminals(orcaPage, worktreeId)
    await newTerminalTab(orcaPage)
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    const chatB = await makeChatFromOutside(orcaPage, worktreeId, first ?? '', 'b')
    await openPage(electronApp, worktreeId, chatA, `${base}/a1`)
    await openPage(electronApp, worktreeId, chatA, `${base}/a2`)
    await openPage(electronApp, worktreeId, chatB, `${base}/b1`)
    await expect.poll(() => hits.get('/b1') ?? 0).toBe(1)
    const show = (chat: Chat) =>
      orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
    await show(chatA)
    await makeChatRoom(orcaPage, chatA.key)
    await show(chatB)
    await makeChatRoom(orcaPage, chatB.key)
    await show(chatA)
    const { right } = await roomPanes(orcaPage, worktreeId)
    const head = paneHead(orcaPage, right)
    const a1 = await pageTabId(orcaPage, worktreeId, 'Page A1')
    const b1 = await pageTabId(orcaPage, worktreeId, 'Page B1')

    // Journey 7: room A shows a Shared tab; after room B, A still shows it.
    await pickFromRowMenu(orcaPage, roomRow(orcaPage, chatA, a1), 'share')
    await sharedGroup(orcaPage, chatA).locator(`[data-chat-room-tree-row="${a1}"]`).click()
    await expect(selectedRoomTab(head, a1)).toBeVisible()
    await show(chatB)
    await expect(selectedRoomTab(head, b1)).toBeVisible()
    await show(chatA)
    await expect(selectedRoomTab(head, a1)).toBeVisible()

    // Journey 4: hide room A's tabs from its header. Room B is not hidden; A comes back hidden.
    const toggle = orcaPage.locator('[data-room-tabs-toggle]')
    await toggle.click()
    await expect(toggle).toHaveAttribute('data-room-tabs-toggle', 'hidden')
    await expect(roomTabRow(orcaPage)).toHaveCount(0)
    await show(chatB)
    await expect(toggle).toHaveAttribute('data-room-tabs-toggle', 'shown')
    await expect(roomTabRow(orcaPage)).toBeVisible()
    await show(chatA)
    await expect(toggle).toHaveAttribute('data-room-tabs-toggle', 'hidden')
    await expect(roomTabRow(orcaPage)).toHaveCount(0)
    // Picking one of its tabs shows them again.
    await roomRow(orcaPage, chatA, await pageTabId(orcaPage, worktreeId, 'Page A2')).click()
    await expect(toggle).toHaveAttribute('data-room-tabs-toggle', 'shown')
    await expect(roomTabRow(orcaPage)).toBeVisible()
  } finally {
    server.close()
  }
})
