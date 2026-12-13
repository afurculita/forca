import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only: a Claude chat shows "Always allow" when Claude suggests a rule it can save, and
// shows an MCP server's form as a question card whose answer goes back as the form's content.
// A fake `claude` (claude-prompts-stub.cjs) asks both; no model is called.

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-claude-prompts-'))
const answersLog = path.join(stubRoot, 'claude-stub.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(answersLog)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

type StubAnswer = { request_id?: string; response?: Record<string, unknown> }

function stubAnswers(): StubAnswer[] {
  if (!existsSync(answersLog)) {
    return []
  }
  return readFileSync(answersLog, 'utf8')
    .split('\n')
    .filter(Boolean)
    .flatMap((line) => {
      const entry = JSON.parse(line) as { answer?: StubAnswer }
      return entry.answer ? [entry.answer] : []
    })
}

async function openClaudeChat(page: Page): Promise<Locator> {
  await waitForSessionReady(page)
  await dismissSetupScriptPrompts(page)
  await waitForActiveWorktree(page)
  await page.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)
  await page.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await page
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const chat = page.locator('[data-native-chat-root="true"]').last()
  await expect(chat).toBeVisible({ timeout: 30_000 })
  return chat
}

async function send(page: Page, chat: Locator, text: string): Promise<void> {
  await chat.getByRole('textbox').click({ force: true })
  await page.keyboard.type(text)
  await chat.getByRole('button', { name: 'Send', exact: true }).click({ force: true })
}

test('Claude approval card offers Always allow and saves the suggested rule', async ({
  orcaPage
}, testInfo) => {
  const chat = await openClaudeChat(orcaPage)
  await send(orcaPage, chat, 'approve-me')

  const T = { timeout: 30_000 }
  const button = (name: string) => chat.getByRole('button', { name, exact: true })
  await expect(button('Allow')).toBeVisible(T)
  await expect(button('Allow for this session')).toBeVisible()
  await expect(button('Always allow')).toBeVisible()
  await expect(button('Deny')).toBeVisible()
  await expect(button('Always allow')).toHaveAttribute(
    'title',
    'Saves allow Bash(npm test:*) to .claude/settings.local.json'
  )
  await orcaPage.screenshot({ path: testInfo.outputPath('approval-card.png') })

  await button('Always allow').click()
  await expect(chat.getByText('Approval answered.').first()).toBeVisible(T)
  const answer = stubAnswers().at(-1)?.response
  expect(answer?.behavior).toBe('allow')
  expect(answer?.updatedPermissions).toEqual([
    {
      type: 'addRules',
      rules: [{ toolName: 'Bash', ruleContent: 'npm test:*' }],
      behavior: 'allow',
      destination: 'localSettings'
    },
    { type: 'setMode', mode: 'acceptEdits', destination: 'session' }
  ])
})

test('an MCP form in a Claude chat shows a question card and answers with form content', async ({
  orcaPage
}, testInfo) => {
  const chat = await openClaudeChat(orcaPage)
  await send(orcaPage, chat, 'elicit-me')

  const T = { timeout: 30_000 }
  await expect(chat.getByText('Which region should the deploy use?').first()).toBeVisible(T)
  const choice = chat.getByRole('button', { name: /eu-west/ }).first()
  await expect(choice).toBeVisible()
  await orcaPage.screenshot({ path: testInfo.outputPath('elicitation-card.png') })
  await choice.click()
  // One single-choice question may send on its own; otherwise Submit sends it.
  const submit = chat.getByRole('button', { name: /^Submit/ })
  if (await submit.isVisible().catch(() => false)) {
    await submit.click().catch(() => undefined)
  }
  await expect(chat.getByText('Form answered.').first()).toBeVisible(T)
  expect(stubAnswers().at(-1)?.response).toEqual({
    action: 'accept',
    content: { region: 'eu-west' }
  })
})

test('skipping an MCP form card tells the server "cancel" and Claude carries on', async ({
  orcaPage
}) => {
  const chat = await openClaudeChat(orcaPage)
  await send(orcaPage, chat, 'elicit-me')

  const T = { timeout: 30_000 }
  await expect(chat.getByText('Which region should the deploy use?').first()).toBeVisible(T)
  await chat.getByRole('button', { name: /^Skip/ }).first().click()
  // The turn is not interrupted: the stub's reply to the answer still arrives.
  await expect(chat.getByText('Form answered.').first()).toBeVisible(T)
  await expect(chat.getByText(/Interrupted/)).toHaveCount(0)
  expect(stubAnswers().at(-1)?.response).toEqual({ action: 'cancel' })
})
