import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only: Recap now. The bar's button writes a recap row into the chat that covers the
// messages since the last recap. A bare `/recap` does the same in a chat whose agent has no
// `/recap` (this fake `claude` lists none) and never reaches the agent. Summaries are off.

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-recap-now-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)
// A fixed recap answer stands in for the chat's agent, which is a stub here.
const RECAP_ANSWER = JSON.stringify({
  headline: 'Hello recap is answered; next, check the reply.',
  goal: 'Say hello to the recap',
  done: ['Answered the hello'],
  problems: []
})
test.use({
  orcaAppExtraEnv: {
    PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}`,
    FORCA_E2E_RECAP_ANSWER: RECAP_ANSWER
  }
})

const visibleChat = (page: Page): Locator =>
  page.locator('[data-native-chat-root="true"]:visible').last()

async function newClaudeChat(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await page
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const chat = visibleChat(page)
  await expect(chat).toBeVisible({ timeout: 30_000 })
  return chat
}

async function send(chat: Locator, text: string, replies: number): Promise<void> {
  await chat.getByRole('textbox').click({ force: true })
  await chat.page().keyboard.type(text)
  await chat.getByRole('button', { name: 'Send', exact: true }).click({ force: true })
  await expect(chat.getByText('Stub reply.')).toHaveCount(replies, { timeout: 30_000 })
}

test('Recap now writes a recap row, and a bare /recap does too without reaching the agent', async ({
  orcaPage,
  electronApp
}, testInfo) => {
  const home = await electronApp.evaluate(({ app }) => app.getPath('home'))
  mkdirSync(path.join(home, '.orca'), { recursive: true })
  writeFileSync(
    path.join(home, '.orca', 'fleet-session-recap.json'),
    JSON.stringify({ model: 'haiku', awayMinutes: 0 })
  )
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

  const chat = await newClaudeChat(orcaPage)
  await send(chat, 'hello recap', 1)
  const bar = chat.locator('[data-forca-session-recap]')
  await expect(bar).toBeVisible({ timeout: 30_000 })

  // The bar's button: one row, titled as asked for. Since 1b17ed8b4 the short card's title has no
  // prompt count; it shows the headline and the results.
  const recapNow = bar.getByRole('button', { name: 'Recap now', exact: true })
  await recapNow.click()
  const rows = chat.locator('[data-forca-session-recap-row]')
  await expect(rows).toHaveCount(1, { timeout: 30_000 })
  await expect(rows.first()).toContainText('Recap · since')
  await expect(rows.first()).not.toContainText('since you left')
  await expect(rows.first()).not.toContainText('prompts')
  await expect(rows.first()).toContainText('Hello recap is answered')
  await expect(rows.first()).toContainText('Answered the hello')
  // Nothing new since that row.
  await expect(recapNow).toBeDisabled()
  await expect(recapNow).toHaveAttribute('title', 'Nothing new since the last recap.')
  await chat.screenshot({ path: testInfo.outputPath('recap-now-row.png') })

  // A bare /recap: Forca's row, not a prompt to the agent.
  await send(chat, 'second prompt', 2)
  await expect(recapNow).toBeEnabled()
  await chat.getByRole('textbox').click({ force: true })
  await orcaPage.keyboard.type('/recap')
  await chat.getByRole('button', { name: 'Send', exact: true }).click({ force: true })
  await expect(rows).toHaveCount(2, { timeout: 30_000 })
  await expect(rows.last()).toContainText('Recap · since')
  await expect(rows.last()).toContainText('Hello recap is answered')
  await expect(chat.getByText('Stub reply.')).toHaveCount(2)
  await expect(chat.getByRole('textbox')).not.toContainText('/recap')

  // The full recap offers Recap now and asking the agent itself.
  await bar.getByRole('button', { name: 'Open full recap' }).click()
  const panel = orcaPage.getByRole('dialog')
  await expect(panel.getByRole('button', { name: 'Recap now', exact: true })).toBeVisible()
  const ask = panel.getByRole('button', { name: 'Ask Claude what it remembers' })
  await expect(ask).toBeVisible()
  await orcaPage.screenshot({ path: testInfo.outputPath('recap-now-panel.png') })
})
