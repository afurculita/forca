import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only: the quick prompt for a new chat (⌥⌘N). Nothing moves until Enter; Enter opens
// the new chat as a clean room with a Back button; ⌥Enter starts it behind the chat on screen.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-quick-chat-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

/** The tab in view in the focused pane, that pane, and how many chat tabs the workspace has. */
function screenState(page: Page): Promise<{ active: string; group: string; chats: number }> {
  return page.evaluate(() => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    const groupId = state.activeGroupIdByWorktree[id] ?? ''
    const group = state.groupsByWorktree[id]?.find((entry) => entry.id === groupId)
    const chats = (state.unifiedTabsByWorktree[id] ?? []).filter(
      (tab) => tab.contentType === 'agent-session'
    ).length
    return { active: group?.activeTabId ?? '', group: groupId, chats }
  })
}

test('the quick prompt starts a new chat as a room that fills the window, and Back returns to the old one', async ({
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await waitForActiveWorktree(orcaPage)
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)

  const prompt = orcaPage.locator('[data-forca-quick-chat]')
  const input = orcaPage.locator('[data-forca-quick-chat-input]')
  const openPrompt = async (): Promise<void> => {
    await orcaPage.keyboard.press('Meta+Alt+KeyN')
    await expect(prompt).toBeVisible()
    await expect(input).toBeFocused()
  }

  // The first chat, the usual way; the shortcut then works from inside its prompt box.
  await orcaPage.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await orcaPage
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const chatBox = orcaPage.locator('[data-native-chat-root="true"]').last().getByRole('textbox')
  await expect(chatBox).toBeVisible(T)
  // The first chat is a plain chat (new chats start as rooms), sharing its pane with a terminal
  // (made here, so it does not hang on the first one being there): the room gets panes of its own.
  await orcaPage.locator('[data-chat-room-start]').click()
  await orcaPage
    .locator('[data-chat-room-start-menu]')
    .getByRole('menuitemradio', { name: /Chat/ })
    .click()
  await expect(orcaPage.locator('[data-chat-room-start]')).toHaveAttribute(
    'data-chat-room-start',
    'chat'
  )
  await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    const groupId = state.activeGroupIdByWorktree[id]
    if (groupId) {
      state.createTab(id, groupId, undefined, { activate: false })
    }
  })
  await chatBox.click({ force: true })
  await orcaPage.keyboard.type('first chat')
  await orcaPage.keyboard.press('Enter')
  await expect(orcaPage.getByText('Stub reply.').first()).toBeVisible(T)
  const first = await screenState(orcaPage)
  expect(first.chats).toBe(1)
  await chatBox.click({ force: true })

  // Esc cancels: nothing moved, nothing new. Room is the default mode.
  await openPrompt()
  await expect(orcaPage.locator('[data-forca-quick-chat-mode="room"]')).toHaveAttribute(
    'aria-checked',
    'true'
  )
  await orcaPage.screenshot({ path: '/tmp/forca-quick-chat-open.png' })
  await orcaPage.keyboard.press('Escape')
  await expect(prompt).toHaveCount(0)
  expect(await screenState(orcaPage)).toEqual(first)

  // Enter: the new chat comes on screen as a room with nothing open yet, and a way back.
  await openPrompt()
  await input.fill('second chat')
  await input.press('Enter')
  await expect.poll(async () => (await screenState(orcaPage)).chats, T).toBe(2)
  await expect.poll(async () => (await screenState(orcaPage)).active, T).not.toBe(first.active)
  const second = await screenState(orcaPage)
  await expect(orcaPage.locator('[data-chat-room-cover="empty"]')).toBeVisible(T)
  // The room fills the window: the old chat's pane (with its terminal) is out of sight.
  const oldPane = orcaPage.locator(`[data-tab-group-body-id="${first.group}"]`)
  await expect(oldPane).toHaveCount(0)
  const back = orcaPage.locator(`[data-chat-room-back="${first.active}"]`)
  await expect(back).toBeVisible(T)
  await orcaPage.screenshot({ path: '/tmp/forca-quick-chat-room.png' })
  // The header toggle shows the other panes beside the room, and hides them again.
  await orcaPage.locator('[data-chat-room-fill="on"]').click()
  await expect(oldPane).toHaveCount(1)
  await orcaPage.locator('[data-chat-room-fill="off"]').click()
  await expect(oldPane).toHaveCount(0)
  await back.click()
  await expect.poll(async () => (await screenState(orcaPage)).active, T).toBe(first.active)
  await expect(oldPane).toHaveCount(1)

  // ⌥Enter: a third chat starts in the background; the chat on screen stays.
  await openPrompt()
  await input.fill('third chat')
  await input.press('Alt+Enter')
  await expect(prompt).toHaveCount(0)
  await expect.poll(async () => (await screenState(orcaPage)).chats, T).toBe(3)
  expect((await screenState(orcaPage)).active).toBe(first.active)
  expect(second.active).not.toBe(first.active)
})
