import { execFile } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { createTerminalTabFromMenu } from '../terminal/layout/terminal-tab-menu'
import {
  claudeTranscriptLines,
  enableNativeChatSetting,
  seedClaudeProviderSession,
  toggleTerminalTabToChatView
} from '../agents/session-fixtures/native-chat-transcript-fixture'
import { showActivePaneAsNativeChat } from '../agents/session-fixtures/native-chat-view'

// Forca fork only (fleet/plans/spaces-rooms.md, step 4): a chat starts as Chat or Room, picked in
// the prompt box before the first message, and a chat that opened 3 tabs is offered a room once.

const ROOMS_KEY = 'forca.chatRooms.rooms.v1'
const DEFAULT_KEY = 'forca.chatRooms.runDefault.v1'
const run = promisify(execFile)

function servePages(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const name = `Page ${(request.url ?? '/').slice(1).toUpperCase()}`
    response.setHeader('content-type', 'text/html')
    response.end(`<title>${name}</title><h1>${name}</h1>`)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}` })
    })
  })
}

/** The active terminal's tab and its chat key. */
async function activeTerminal(
  page: Page
): Promise<{ tabId: string; terminalId: string; paneKey: string; worktreeId: string }> {
  const { paneKey, worktreeId } = await waitForActivePaneHookDescriptor(page)
  const terminalId = paneKey.split(':')[0] ?? ''
  const tabId = await page.evaluate(
    ({ worktreeId, terminalId }) =>
      window.__store
        ?.getState()
        .unifiedTabsByWorktree[worktreeId]?.find(
          (tab) => tab.contentType === 'terminal' && tab.entityId === terminalId
        )?.id ?? '',
    { worktreeId, terminalId }
  )
  return { tabId, terminalId, paneKey, worktreeId }
}

function isRoom(page: Page, chat: string): Promise<boolean> {
  return page.evaluate(
    ({ key, chat }) => {
      const saved: { rooms?: Record<string, { on?: boolean } | undefined> } = JSON.parse(
        localStorage.getItem(key) ?? '{}'
      )
      return saved.rooms?.[chat]?.on === true
    },
    { key: ROOMS_KEY, chat }
  )
}

/** How many tab groups (panes) a workspace has. */
function groupCount(page: Page, worktreeId: string): Promise<number> {
  return page.evaluate(
    (id) => window.__store?.getState().groupsByWorktree[id]?.length ?? 0,
    worktreeId
  )
}

/** The titles in a room's right strip, in strip order. */
function rightStripTitles(page: Page, worktreeId: string): Promise<string[]> {
  return page.evaluate(
    ({ key, worktreeId }) => {
      const saved: { panes?: Record<string, { right?: string } | undefined> } = JSON.parse(
        localStorage.getItem(key) ?? '{}'
      )
      const right = saved.panes?.[worktreeId]?.right
      const state = window.__store?.getState()
      const group = state?.groupsByWorktree[worktreeId]?.find((entry) => entry.id === right)
      const tabs = state?.unifiedTabsByWorktree[worktreeId] ?? []
      return (group?.tabOrder ?? []).map((id) => tabs.find((tab) => tab.id === id)?.label ?? '')
    },
    { key: ROOMS_KEY, worktreeId }
  )
}

async function openPage(
  electronApp: ElectronApplication,
  worktreeId: string,
  chatTabId: string,
  url: string
): Promise<void> {
  const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
  )
  await run(
    process.execPath,
    [
      path.join(process.cwd(), 'out', 'cli', 'index.js'),
      'tab',
      'create',
      '--url',
      url,
      '--worktree',
      `id:${worktreeId}`,
      '--json'
    ],
    { env: { ...env, ORCA_USER_DATA_PATH: userDataPath, ORCA_TAB_ID: chatTabId } }
  )
}

test('a new chat starts as a room, and Chat or Room can be picked before the first message', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  // A terminal made now (after the first one is up), shown as a chat with no message yet.
  await waitForActivePaneHookDescriptor(orcaPage)
  await createTerminalTabFromMenu(orcaPage)
  await enableNativeChatSetting(orcaPage)
  await showActivePaneAsNativeChat(orcaPage, 'claude', 'Claude')
  const { tabId, paneKey, worktreeId } = await activeTerminal(orcaPage)
  const chat = `tab:${tabId}`

  const trigger = orcaPage.locator('[data-chat-room-start]')
  await expect(trigger).toBeVisible()
  // The built-in default is Room: a new chat with no message becomes a room by itself.
  await expect(trigger).toHaveAttribute('data-chat-room-start', 'room')
  await expect.poll(() => isRoom(orcaPage, chat)).toBe(true)
  await expect(orcaPage.getByText('Nothing open yet')).toBeVisible()

  const menu = orcaPage.locator('[data-chat-room-start-menu]')
  const pick = async (name: RegExp): Promise<void> => {
    await trigger.click()
    await expect(menu).toBeVisible()
    await menu.getByRole('menuitemradio', { name }).click()
  }
  await expect.poll(() => groupCount(orcaPage, worktreeId)).toBe(2)
  await pick(/Chat/)
  await expect.poll(() => isRoom(orcaPage, chat)).toBe(false)
  await expect(trigger).toHaveAttribute('data-chat-room-start', 'chat')
  await expect(orcaPage.getByText('Nothing open yet')).toHaveCount(0)
  // Back to Chat, the room's empty right side closes.
  await expect.poll(() => groupCount(orcaPage, worktreeId)).toBe(1)

  await trigger.click()
  await expect(menu).toBeVisible()
  // Let the menu's open animation finish, so the screenshot shows it fully drawn.
  await menu.evaluate((element) =>
    Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished))
  )
  await orcaPage.screenshot({ path: '/tmp/forca-step4-switch.png' })
  await menu.getByRole('menuitemradio', { name: /Room/ }).click()
  await expect.poll(() => isRoom(orcaPage, chat)).toBe(true)
  await expect(trigger).toHaveAttribute('data-chat-room-start', 'room')
  await expect(orcaPage.getByText('Nothing open yet')).toBeVisible()

  // "Make this my default" saves Room as the person's own pick.
  await trigger.click()
  await menu.locator('[data-chat-room-start-default]').click()
  await expect
    .poll(() => orcaPage.evaluate((key) => localStorage.getItem(key), DEFAULT_KEY))
    .toBe(JSON.stringify({ mode: 'room', picked: true }))

  // Once the chat has a message, the switch is gone; the room stays.
  const transcriptPath = path.join(mkdtempSync(path.join(tmpdir(), 'forca-start-')), 'chat.jsonl')
  writeFileSync(
    transcriptPath,
    claudeTranscriptLines({
      sessionId: 'e2e-start-session',
      userText: 'Start working.',
      assistantText: 'Working on it in this room.'
    })
  )
  await seedClaudeProviderSession(orcaPage, {
    paneKey,
    worktreeId,
    sessionId: 'e2e-start-session',
    transcriptPath
  })
  await expect(orcaPage.getByText('Working on it in this room.')).toBeVisible()
  await expect(trigger).toHaveCount(0)
  expect(await isRoom(orcaPage, chat)).toBe(true)

  // "Turn back into a chat" with nothing open on the right closes that empty side too.
  await expect.poll(() => groupCount(orcaPage, worktreeId)).toBe(2)
  await orcaPage
    .locator(`[data-chat-room-title-bar="${chat}"]`)
    .getByRole('button', { name: 'Room actions' })
    .click()
  await orcaPage.getByRole('menuitem', { name: 'Turn back into a chat' }).click()
  await expect.poll(() => isRoom(orcaPage, chat)).toBe(false)
  await expect.poll(() => groupCount(orcaPage, worktreeId)).toBe(1)
})

test('a chat with 3 open tabs is offered a room once, and Undo turns it back', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const { server, base } = await servePages()
  try {
    const { tabId, terminalId, paneKey, worktreeId } = await activeTerminal(orcaPage)
    const chat = `tab:${tabId}`
    const transcriptPath = path.join(mkdtempSync(path.join(tmpdir(), 'forca-offer-')), 'chat.jsonl')
    writeFileSync(
      transcriptPath,
      claudeTranscriptLines({
        sessionId: 'e2e-offer-session',
        userText: 'Look these up.',
        assistantText: 'I opened three pages.'
      })
    )
    await enableNativeChatSetting(orcaPage)
    await seedClaudeProviderSession(orcaPage, {
      paneKey,
      worktreeId,
      sessionId: 'e2e-offer-session',
      transcriptPath
    })
    await toggleTerminalTabToChatView(orcaPage, { tabId: terminalId, worktreeId })
    await expect(orcaPage.getByText('I opened three pages.')).toBeVisible()
    // A chat that already has messages keeps its mode under the Room default, and has no switch.
    expect(await isRoom(orcaPage, chat)).toBe(false)
    await expect(orcaPage.locator('[data-chat-room-start]')).toHaveCount(0)

    const offer = orcaPage.locator('[data-chat-room-offer]')
    for (const name of ['one', 'two']) {
      await openPage(electronApp, worktreeId, tabId, `${base}/${name}`)
    }
    await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), tabId)
    await expect(orcaPage.locator('[data-chat-tab-chip]')).toHaveCount(2)
    await expect(offer).toHaveCount(0)

    await openPage(electronApp, worktreeId, tabId, `${base}/three`)
    await orcaPage.evaluate((id) => window.__store?.getState().activateTab(id), tabId)
    await expect(offer).toBeVisible()
    await expect(offer).toContainText('This chat opened 3 pages. Keep them together in a room?')
    await orcaPage.screenshot({ path: '/tmp/forca-step4-offer.png' })

    await offer.getByRole('button', { name: 'Make it a room' }).click()
    await expect.poll(() => isRoom(orcaPage, chat)).toBe(true)
    const moved = orcaPage.locator('[data-chat-room-moved]')
    await expect(moved).toContainText('Moved 3 tabs into this room')
    await expect(offer).toHaveCount(0)
    // The right strip keeps the order the pages were opened in.
    await expect
      .poll(() => rightStripTitles(orcaPage, worktreeId))
      .toEqual(['Page ONE', 'Page TWO', 'Page THREE'])
    await orcaPage.screenshot({ path: '/tmp/forca-step4-moved.png' })

    await moved.getByRole('button', { name: 'Undo' }).click()
    await expect.poll(() => isRoom(orcaPage, chat)).toBe(false)
    await expect(moved).toHaveCount(0)
    // It asked once: back as a chat, the offer does not come again.
    await expect(orcaPage.locator('[data-fleet-chat-tab-chips]')).toBeVisible()
    await expect(offer).toHaveCount(0)
  } finally {
    server.close()
  }
})
