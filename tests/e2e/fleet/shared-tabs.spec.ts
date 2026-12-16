import { execFile } from 'node:child_process'
import path from 'node:path'
import { promisify } from 'node:util'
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
import { sendToTerminal } from '../terminal/layout/terminal-pane-operations'
import { getTerminalContentForPtyId } from '../terminal/lifecycle/terminal-pty-readiness'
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
  // Why: each test starts chats and rooms in the real app and waits on pages and terminals.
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

// Step 2: the shared section. Its icon starts the room pane's strip, shared tabs follow it tinted,
// a line above the content says it is shared, the icon folds the section to a count, and closing a
// shared page says "Closed in all rooms" with an Undo that brings it back shared.
test('the shared section draws, folds, and closing a shared page can be undone', async ({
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
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    for (const name of ['a1', 'a2', 'a3', 'a4']) {
      await openPage(electronApp, worktreeId, chatA, `${base}/${name}`)
    }
    await expect.poll(() => hits.get('/a4') ?? 0).toBe(1)
    await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chatA.tabId)
    await makeChatRoom(orcaPage, chatA.key)
    const { right } = await roomPanes(orcaPage, worktreeId)
    const strip = orcaPage.locator(`[data-tab-group-strip-id="${right}"]`)
    const head = strip.locator('[data-room-shared-head]')
    const sharedSlots = strip.locator('[data-tab-strip-slot][data-room-shared]')
    const line = orcaPage.locator('[data-shared-tab-line]')

    // Empty: just the icon in a faint dashed box.
    await expect(head).toHaveAttribute('data-empty', '')
    await expect(sharedSlots).toHaveCount(0)
    await strip.screenshot({ path: '/tmp/forca-shared-step2-empty.png' })

    // One shared page: it leads the strip, ends the section, and its content says it is shared.
    const ids: string[] = []
    for (const title of ['Page A1', 'Page A2', 'Page A3']) {
      ids.push(await pageTabId(orcaPage, worktreeId, title))
    }
    await pickFromTabMenu(
      orcaPage,
      strip.locator(`[data-tab-id="${ids[0]}"]`),
      'Share with all rooms'
    )
    await expect(sharedSlots).toHaveCount(1)
    await expect(sharedSlots.first()).toHaveAttribute('data-room-shared', 'end')
    await expect(head).not.toHaveAttribute('data-empty', '')
    await strip.locator(`[data-tab-id="${ids[0]}"]`).click()
    await expect(line).toBeVisible()
    await expect(line).toContainText('Shared with')
    await strip.screenshot({ path: '/tmp/forca-shared-step2-one.png' })

    // Three shared pages.
    for (const id of ids.slice(1)) {
      await pickFromTabMenu(
        orcaPage,
        strip.locator(`[data-tab-id="${id}"]`),
        'Share with all rooms'
      )
    }
    await expect(sharedSlots).toHaveCount(3)
    await expect(sharedSlots.last()).toHaveAttribute('data-room-shared', 'end')
    await strip.screenshot({ path: '/tmp/forca-shared-step2-three.png' })
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step2-window.png' })

    // Fold to a count: the shared tabs leave the strip but the open one, which stays on screen.
    const a4 = await pageTabId(orcaPage, worktreeId, 'Page A4')
    await strip.locator(`[data-tab-id="${a4}"]`).click()
    await expect(line).toBeHidden()
    await head.click()
    await expect(head).toHaveAttribute('data-folded', '')
    await expect(head).toContainText('3')
    await expect(sharedSlots).toHaveCount(0)
    await strip.screenshot({ path: '/tmp/forca-shared-step2-folded.png' })
    await head.click()
    await expect(sharedSlots).toHaveCount(3)

    // Closing a shared page says so, and Undo brings it back shared.
    await strip.locator(`[data-tab-id="${ids[0]}"]`).hover()
    await strip
      .locator(`[data-tab-id="${ids[0]}"]`)
      .getByRole('button', { name: 'Close tab' })
      .click()
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', false)
    const toast = orcaPage.locator('[data-sonner-toast]', { hasText: 'Closed in all rooms' })
    await expect(toast).toBeVisible()
    await toast.getByRole('button', { name: 'Undo' }).click()
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A1', true)
    const reopened = await pageTabId(orcaPage, worktreeId, 'Page A1')
    await expect
      .poll(async () =>
        Object.hasOwn((await savedOwners(orcaPage, worktreeId)).shared ?? {}, reopened)
      )
      .toBe(true)
    await expect(sharedSlots).toHaveCount(3)
  } finally {
    server.close()
  }
})

async function dragTab(
  page: Page,
  from: Locator,
  to: Locator,
  beforeDrop?: () => Promise<void>
): Promise<void> {
  const a = await from.boundingBox()
  const b = await to.boundingBox()
  if (!a || !b) {
    throw new Error('Tab or drop target is not laid out')
  }
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 20 })
  await beforeDrop?.()
  await page.mouse.up()
}

// Step 3: drag a tab onto the shared section to share it, and drag a shared tab among a room's own
// tabs to give it to that room.
test('dragging a tab into the shared section shares it, and dragging it out gives it to the room', async ({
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
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    await createTerminalTabFromMenu(orcaPage)
    const chatB = await makeChat(orcaPage, worktreeId, 'b')
    await openPage(electronApp, worktreeId, chatA, `${base}/a1`)
    await openPage(electronApp, worktreeId, chatA, `${base}/a2`)
    await openPage(electronApp, worktreeId, chatB, `${base}/b1`)
    await expect.poll(() => hits.get('/b1') ?? 0).toBe(1)

    const show = (chat: Chat) =>
      orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chat.tabId)
    await show(chatA)
    await makeChatRoom(orcaPage, chatA.key)
    const { right } = await roomPanes(orcaPage, worktreeId)
    const strip = orcaPage.locator(`[data-tab-group-strip-id="${right}"]`)
    const head = strip.locator('[data-room-shared-head]')
    await show(chatB)
    await makeChatRoom(orcaPage, chatB.key)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatB.key}"]`)).toBeVisible()

    // Room A: drag A2 onto the empty section icon.
    await show(chatA)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A2', true)
    const a2 = await pageTabId(orcaPage, worktreeId, 'Page A2')
    await dragTab(orcaPage, strip.locator(`[data-tab-id="${a2}"]`), head, async () => {
      await expect(head).toHaveAttribute('data-drop-over', '')
      await expect(orcaPage.locator('[data-room-shared-drop-hint]')).toHaveText('Drop to share')
      const box = await head.boundingBox()
      await orcaPage.screenshot({
        path: '/tmp/forca-shared-step3-drag.png',
        clip: { x: Math.max(0, (box?.x ?? 0) - 20), y: 0, width: 700, height: 90 }
      })
    })
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).shared?.[a2]?.from)
      .toBe(chatA.key)
    await expect(head).not.toHaveAttribute('data-drag-active', '')
    await expect(
      orcaPage.locator('[data-sonner-toast]', { hasText: 'Shared with all rooms' })
    ).toBeVisible()

    // Room B has it, first in its strip, and it did not load again.
    await show(chatB)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A2', true)
    await expect(strip.locator('[data-tab-strip-slot][data-room-shared]')).toHaveCount(1)
    expect(hits.get('/a2')).toBe(1)

    // Room B drags it onto its own page B1: it now belongs to room B and leaves room A.
    const b1 = await pageTabId(orcaPage, worktreeId, 'Page B1')
    await dragTab(
      orcaPage,
      strip.locator(`[data-tab-id="${a2}"]`),
      strip.locator(`[data-tab-id="${b1}"]`)
    )
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).links?.[a2]?.chat)
      .toBe(chatB.key)
    await expect(strip.locator('[data-tab-strip-slot][data-room-shared]')).toHaveCount(0)
    await show(chatA)
    await expectStripPage(orcaPage, strip, worktreeId, 'Page A2', false)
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
  const chatA = await makeChat(orcaPage, worktreeId, 'a')
  await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), chatA.tabId)
  await makeChatRoom(orcaPage, chatA.key)
  const { right } = await roomPanes(orcaPage, worktreeId)
  const strip = orcaPage.locator(`[data-tab-group-strip-id="${right}"]`)
  // A new terminal from the room strip's "+" lands in the room's right pane.
  const terminalsBefore = await orcaPage.evaluate(
    (id) => window.__store?.getState().unifiedTabsByWorktree[id]?.map((tab) => tab.id) ?? [],
    worktreeId
  )
  await strip.locator('[data-contextual-tour-target="tab-create-menu"]').click()
  await orcaPage
    .getByRole('menu')
    .getByRole('button', { name: /New Terminal/i })
    .first()
    .click()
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
  const terminalTab = strip.locator(`[data-tab-id="${terminalTabId}"]`)
  await expect(terminalTab).toBeVisible()

  await pickFromTabMenu(orcaPage, terminalTab, 'Share with all rooms')
  await expect
    .poll(async () =>
      Object.hasOwn((await savedOwners(orcaPage, worktreeId)).shared ?? {}, terminalTabId)
    )
    .toBe(true)
  await terminalTab.click()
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
// shared ones, with its own shared section, and closing a pane moves its tabs to the one beside it.
// (Since step 7 the split is room A's own, so room B does not draw it.)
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
    const chatA = await makeChat(orcaPage, worktreeId, 'a')
    await createTerminalTabFromMenu(orcaPage)
    const chatB = await makeChat(orcaPage, worktreeId, 'b')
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
    const top = orcaPage.locator(`[data-tab-group-strip-id="${right}"]`)
    const below = orcaPage.locator(`[data-tab-group-strip-id="${bottom}"]`)
    await expect(below).toBeVisible()
    await expectStripPage(orcaPage, top, worktreeId, 'Page A2', true)
    const a2 = await pageTabId(orcaPage, worktreeId, 'Page A2')
    // Dropped on the middle of the bottom pane's body, which moves a tab into that pane.
    const tabBox = await top.locator(`[data-tab-id="${a2}"]`).boundingBox()
    const belowBox = await below.boundingBox()
    if (!tabBox || !belowBox) {
      throw new Error('Tab or bottom pane is not laid out')
    }
    await orcaPage.mouse.move(tabBox.x + tabBox.width / 2, tabBox.y + tabBox.height / 2)
    await orcaPage.mouse.down()
    // The middle of the pane: near an edge the drop makes a new split instead.
    const bottomEdge = await orcaPage.evaluate(() => window.innerHeight)
    await orcaPage.mouse.move(belowBox.x + belowBox.width / 2, (belowBox.y + bottomEdge) / 2, {
      steps: 20
    })
    await orcaPage.mouse.up()
    await expect.poll(() => groupOfTab(orcaPage, worktreeId, a2)).toBe(bottom)
    await expect(below.locator('[data-room-shared-head]')).toBeVisible()

    // Room B does not draw room A's split at all (step 7: each room has its own splits).
    await show(chatB)
    await expect(below).toHaveCount(0)
    await expectStripPage(orcaPage, top, worktreeId, 'Page B1', true)
    await expectStripPage(orcaPage, top, worktreeId, 'Page A2', false)

    // Back in room A, it shares A2 from the bottom pane.
    await show(chatA)
    await expect(below.locator(`[data-tab-id="${a2}"]`)).toBeVisible()
    await pickFromTabMenu(orcaPage, below.locator(`[data-tab-id="${a2}"]`), 'Share with all rooms')
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).shared?.[a2]?.from)
      .toBe(chatA.key)

    // Closing the bottom pane moves A2 up instead of closing it; the page does not load again.
    await below.locator(`[data-tab-id="${a2}"]`).click()
    await below.locator('[data-pane-actions-menu-trigger]').click()
    await orcaPage.getByRole('menuitem', { name: 'Close split pane' }).click()
    await expect.poll(() => groupOfTab(orcaPage, worktreeId, a2)).toBe(right)
    await expect(below).toHaveCount(0)
    await expectStripPage(orcaPage, top, worktreeId, 'Page A2', true)
    // Still shared, so it leads the top pane's strip in its shared section.
    await expect(top.locator('[data-tab-id]').first()).toHaveAttribute('data-tab-id', a2)
    await expect(top.locator('[data-tab-strip-slot][data-room-shared]')).toHaveCount(1)
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step5-closed.png' })

    // Room B sees the shared page in its strip too.
    await show(chatB)
    await expectStripPage(orcaPage, top, worktreeId, 'Page A2', true)
    await expect(top.locator('[data-tab-strip-slot][data-room-shared]')).toHaveCount(1)
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step5-room-b.png' })
    expect(hits.get('/a2')).toBe(1)
  } finally {
    server.close()
  }
})

function savedBottomPane(
  page: Page,
  chat: string
): Promise<{ groupId?: string; folded?: boolean }> {
  return page.evaluate(
    (id) => JSON.parse(localStorage.getItem('forca.chatRooms.bottomPane.v2') ?? '{}')?.[id] ?? {},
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

// Step 6: "Add bottom pane" in the room's ⋯ menu splits the right side down with a terminal, and
// ⌘J folds and unfolds it. The terminal keeps running while folded. (Since step 7 the pane is the
// room's own; the step 7 test covers the other room.)
test('the room bottom pane: added from the ⋯ menu, shared, and folded with ⌘J', async ({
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
    const { right } = await roomPanes(orcaPage, worktreeId)
    await show(chatB)
    await makeChatRoom(orcaPage, chatB.key)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatB.key}"]`)).toBeVisible()

    // Room A adds a bottom pane from its ⋯ menu: a terminal opens there, below the room's page.
    await show(chatA)
    await orcaPage.locator(`[data-chat-room-menu="${chatA.key}"]`).click()
    await orcaPage.getByRole('menuitem', { name: 'Add bottom pane' }).click()
    await expect.poll(async () => (await savedBottomPane(orcaPage, chatA.key)).groupId).toBeTruthy()
    const bottom = (await savedBottomPane(orcaPage, chatA.key)).groupId ?? ''
    const below = orcaPage.locator(`[data-tab-group-strip-id="${bottom}"]`)
    const top = orcaPage.locator(`[data-tab-group-strip-id="${right}"]`)
    await expect(below).toBeVisible()
    await expect.poll(() => terminalInGroup(orcaPage, worktreeId, bottom)).toBeTruthy()
    const dev = (await terminalInGroup(orcaPage, worktreeId, bottom)) ?? ''
    const topBox = await top.boundingBox()
    const belowBox = await below.boundingBox()
    // The pane above keeps most of the height.
    expect((belowBox?.y ?? 0) - (topBox?.y ?? 0)).toBeGreaterThan(
      ((orcaPage.viewportSize()?.height ?? 0) - (topBox?.y ?? 0)) * 0.55
    )

    // Room A shares the dev server terminal.
    await pickFromTabMenu(orcaPage, below.locator(`[data-tab-id="${dev}"]`), 'Share with all rooms')
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).shared?.[dev]?.from)
      .toBe(chatA.key)
    const ptyBefore = await orcaPage.evaluate(
      (id) => window.__store?.getState().ptyIdsByTabId[id],
      dev
    )

    // ⌘J folds it, and ⌘J again brings it back.
    await orcaPage.keyboard.press('Meta+J')
    await expect(below).toHaveCount(0)
    await expect.poll(async () => (await savedBottomPane(orcaPage, chatA.key)).folded).toBe(true)
    await expect(top).toBeVisible()
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step6-folded.png' })
    await orcaPage.keyboard.press('Meta+J')
    await expect(below.locator(`[data-tab-id="${dev}"]`)).toBeVisible()
    // The terminal kept running while folded: same process.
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

function roomOwnPanes(page: Page, chat: string): Promise<string[]> {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem('forca.chatRooms.roomPanes.v1') ?? '{}')?.[key] ?? [],
    chat
  )
}

async function addBottomPane(page: Page, chat: Chat, worktreeId: string): Promise<string> {
  await page.locator(`[data-chat-room-menu="${chat.key}"]`).click()
  await page.getByRole('menuitem', { name: 'Add bottom pane' }).click()
  const read = () =>
    page.evaluate(
      (key) =>
        JSON.parse(localStorage.getItem('forca.chatRooms.bottomPane.v2') ?? '{}')?.[key]?.groupId ??
        '',
      chat.key
    )
  await expect.poll(read).not.toBe('')
  const bottom: string = await read()
  await expect.poll(() => terminalInGroup(page, worktreeId, bottom)).toBeTruthy()
  return bottom
}

// Step 7: each room has its own splits. Room A is split down, room B is not. A shared dev server
// terminal shows at the bottom in A and in B's only right pane, and keeps its output both ways.
test('each room keeps its own splits, and a shared terminal follows into a room without its pane', async ({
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
    const { right } = await roomPanes(orcaPage, worktreeId)
    const top = orcaPage.locator(`[data-tab-group-strip-id="${right}"]`)
    await show(chatB)
    await makeChatRoom(orcaPage, chatB.key)
    await expect(orcaPage.locator(`[data-chat-room-tree-button="${chatB.key}"]`)).toBeVisible()

    // Room A: a bottom pane with the dev server, shared with every room.
    await show(chatA)
    const bottomA = await addBottomPane(orcaPage, chatA, worktreeId)
    const belowA = orcaPage.locator(`[data-tab-group-strip-id="${bottomA}"]`)
    await expect.poll(() => roomOwnPanes(orcaPage, chatA.key)).toContain(bottomA)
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
    await pickFromTabMenu(
      orcaPage,
      belowA.locator(`[data-tab-id="${dev}"]`),
      'Share with all rooms'
    )
    await expect
      .poll(async () => (await savedOwners(orcaPage, worktreeId)).shared?.[dev]?.from)
      .toBe(chatA.key)
    const pagesBefore = await guests(electronApp)

    // Room B is not split: no bottom pane, and the dev server comes into its only right pane.
    await show(chatB)
    await expect(belowA).toHaveCount(0)
    await expect.poll(() => groupOfTab(orcaPage, worktreeId, dev)).toBe(right)
    await top.locator(`[data-tab-id="${dev}"]`).click()
    await expect
      .poll(() => getTerminalContentForPtyId(orcaPage, pty, 4000))
      .toContain('dev-server-77')
    expect(await ptyId()).toBe(pty)
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step7-room-b.png' })

    // Back in room A, the bottom pane shows again and the dev server is back in it. (A pane that
    // lost its last tab closes, so room A makes it again in the same place.)
    await show(chatA)
    const bottomAgain = async (): Promise<string> =>
      (await savedBottomPane(orcaPage, chatA.key)).groupId ?? ''
    await expect.poll(async () => groupOfTab(orcaPage, worktreeId, dev)).toBe(await bottomAgain())
    const homeA = await bottomAgain()
    const belowHome = orcaPage.locator(`[data-tab-group-strip-id="${homeA}"]`)
    await expect(belowHome.locator(`[data-tab-id="${dev}"]`)).toBeVisible()
    await expect
      .poll(() => getTerminalContentForPtyId(orcaPage, pty, 4000))
      .toContain('dev-server-77')
    expect(await ptyId()).toBe(pty)
    const homeBox = await belowHome.boundingBox()
    const topBox = await top.boundingBox()
    // Still a bottom pane: below the room's page, which keeps most of the height.
    expect((homeBox?.y ?? 0) - (topBox?.y ?? 0)).toBeGreaterThan(300)
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step7-room-a.png' })

    // Room B adds its own bottom pane; room A does not show it.
    await show(chatB)
    await orcaPage.getByText('Room b is ready.').click()
    const bottomB = await addBottomPane(orcaPage, chatB, worktreeId)
    const belowB = orcaPage.locator(`[data-tab-group-strip-id="${bottomB}"]`)
    await expect(belowB).toBeVisible()
    await expect(belowHome).toHaveCount(0)
    await show(chatA)
    await expect.poll(async () => groupOfTab(orcaPage, worktreeId, dev)).toBe(await bottomAgain())
    await expect(
      orcaPage.locator(`[data-tab-group-strip-id="${await bottomAgain()}"] [data-tab-id="${dev}"]`)
    ).toBeVisible()
    await expect(belowB).toHaveCount(0)
    await orcaPage.screenshot({ path: '/tmp/forca-shared-step7-both.png' })

    // No page loaded again through all of it.
    expect(await guests(electronApp)).toEqual(pagesBefore)
    expect(hits.get('/a1')).toBe(1)
    expect(hits.get('/b1')).toBe(1)
  } finally {
    server.close()
  }
})
