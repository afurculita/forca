import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-setup'
import { makeChatRoom } from './chat-room-hook'
import { startAgentFromStartBox } from './start-box-e2e'

// Forca fork only (fleet/plans/launcher-sidebar.md, steps 3 and 4): with a room on screen, the
// sidebar Start box opens the room's "+" menu, and a tree row's + aims it at that row, with a
// dashed row where the new view will land. A fake `claude` (claude-prompts-stub.cjs) answers.

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-start-box-room-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

const T = { timeout: 30_000 }

/** A native chat that has answered once, made a room. */
async function startRoom(orcaPage: Page): Promise<void> {
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)
  await turnSpacesOn(orcaPage)
  await startAgentFromStartBox(orcaPage)
  const chatBox = orcaPage.locator('[data-native-chat-root="true"]').last().getByRole('textbox')
  await expect(chatBox).toBeVisible(T)
  await chatBox.click({ force: true })
  await orcaPage.keyboard.type('room chat')
  await orcaPage.keyboard.press('Enter')
  await expect(orcaPage.getByText('Stub reply.').first()).toBeVisible(T)
  const sessionId = await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    const tabs = state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []
    return tabs.find((tab) => tab.contentType === 'agent-session')?.entityId ?? ''
  })
  expect(sessionId).not.toBe('')
  await makeChatRoom(orcaPage, `session:${sessionId}`)
}

test('start box in a room: the plain box starts a new room; header and row + aim it', async ({
  orcaPage
}) => {
  // A chat answers first, then two views start in its room.
  test.setTimeout(180_000)
  await waitForSessionReady(orcaPage)
  await waitForActiveWorktree(orcaPage)
  await startRoom(orcaPage)

  const tabIds = () =>
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).map((tab) => tab.id)
    })
  const newId = async (before: string[]): Promise<string> => {
    await expect.poll(async () => (await tabIds()).length, T).toBe(before.length + 1)
    return (await tabIds()).find((id) => !before.includes(id))!
  }
  const list = orcaPage.getByTestId('start-box-list')
  // The kind chips under the empty box (fleet/plans/start-box-results.md step 3).
  const kindChip = (name: string) =>
    list.getByTestId('start-box-kinds').getByRole('button', { name, exact: true }).first()
  const box = orcaPage.getByTestId('sidebar-start-box')
  const where = orcaPage.getByTestId('sidebar-start-box-where')

  // The plain box never adds to the room on screen: no dashed row, and it says so.
  await box.click()
  await expect(list).toBeVisible(T)
  await expect(where).toHaveText('Opens in a new room', T)
  await expect(orcaPage.locator('[data-start-box-landing="under"]')).toHaveCount(0)
  await orcaPage.keyboard.press('Escape')
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)

  // The empty room's + puts its first terminal in the room.
  const before = await tabIds()
  await orcaPage.locator('[data-chat-room-add]').first().click()
  await orcaPage.getByRole('menuitem', { name: 'New terminal' }).click()
  const terminal = await newId(before)
  const terminalRow = orcaPage.locator(`[data-chat-room-tree-row="${terminal}"]`)
  await expect(terminalRow).toBeVisible(T)
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)

  // The terminal row's + aims the box at it, and a dashed row shows the spot under it.
  await terminalRow.hover()
  await orcaPage.locator(`[data-chat-room-tree-add="${terminal}"]`).click()
  await expect(list).toBeVisible(T)
  await expect(where).toHaveText(/^Opens under /, T)
  const landing = orcaPage.locator('[data-start-box-landing="under"]')
  await expect(landing).toHaveCount(1, T)
  const terminalBlock = orcaPage
    .locator('div')
    .filter({ has: terminalRow })
    .filter({ has: landing })
  await expect(terminalBlock.first()).toBeVisible(T)

  const beforePage = await tabIds()
  await kindChip('New Browser Tab').click()
  const page = await newId(beforePage)
  await expect(orcaPage.locator(`[data-chat-room-tree-row="${page}"]`)).toBeVisible(T)
  // The dashed row goes once the box closes.
  await expect(landing).toHaveCount(0, T)

  // The room header's + does the same for the view on screen.
  await orcaPage.locator('[data-room-view-add]').last().click()
  await expect(box).toHaveAttribute('aria-expanded', 'true', T)
  await expect(where).toHaveText(/^Opens under /, T)
  await orcaPage.keyboard.press('Escape')
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)
})
