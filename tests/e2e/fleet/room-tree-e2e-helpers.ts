import { execFile } from 'node:child_process'
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { turnSpacesOn } from './spaces-e2e-helpers'

// Shared by the room tree specs (fleet/plans/room-tree.md). A fake `claude`
// (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

export const run = promisify(execFile)
const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-room-tree-'))
export const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

/** Pass to `test.use({ orcaAppExtraEnv })` so the app finds the fake `claude` first. */
export const stubPathEnv = { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` }

export type Chat = { worktreeId: string; sessionId: string }

/** A native chat that has answered once: a room (the default), or picked as a plain chat. */
export async function startChat(orcaPage: Page, as: 'room' | 'chat'): Promise<Chat> {
  const T = { timeout: 30_000 }
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)
  await turnSpacesOn(orcaPage)
  await orcaPage.getByTestId('sidebar-start-box').click()
  await orcaPage
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const chatBox = orcaPage.locator('[data-native-chat-root="true"]').last().getByRole('textbox')
  await expect(chatBox).toBeVisible(T)
  if (as === 'chat') {
    await orcaPage.locator('[data-chat-room-start]').click()
    await orcaPage
      .locator('[data-chat-room-start-menu]')
      .getByRole('menuitemradio', { name: /Chat/ })
      .click()
  }
  await chatBox.click({ force: true })
  await orcaPage.keyboard.type('tree chat')
  await orcaPage.keyboard.press('Enter')
  await expect(orcaPage.getByText('Stub reply.').first()).toBeVisible(T)
  return orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    const worktreeId = state.activeWorktreeId ?? ''
    const tab = (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
      (entry) => entry.contentType === 'agent-session'
    )
    return { worktreeId, sessionId: tab?.entityId ?? '' }
  })
}

export function pageTabId(orcaPage: Page, worktreeId: string, url: string): Promise<string | null> {
  return orcaPage.evaluate(
    ({ worktreeId, url }) => {
      const state = window.__store!.getState()
      const page = state.browserTabsByWorktree[worktreeId]?.find((tab) => tab.url === url)
      return (
        state.unifiedTabsByWorktree[worktreeId]?.find(
          (tab) => tab.contentType === 'browser' && tab.entityId === page?.id
        )?.id ?? null
      )
    },
    { worktreeId, url }
  )
}

/** Drags a sidebar row with the mouse onto a target that shows up once the drag has started. */
export async function dragRowTo(page: Page, from: Locator, to: Locator): Promise<void> {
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
  await page.mouse.up()
}
