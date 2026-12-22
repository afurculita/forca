import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only: when the agent's reply ends with next steps, buttons under it send their own
// text, word for word, as the next message; the unused ones stay. The fake `claude` answers the chat and the Haiku call (next-steps-stub.cjs).

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-next-steps-'))
const logPath = path.join(stubRoot, 'claude-stub.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'next-steps-stub.cjs')
  )} ${JSON.stringify(logPath)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({
  orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` }
})

test("a reply's next steps show as buttons, and a click sends one", async ({ orcaPage }) => {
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

  await orcaPage.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await orcaPage
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const chatRoot = orcaPage.locator('[data-native-chat-root="true"]').last()
  const chatBox = chatRoot.getByRole('textbox')
  await expect(chatBox).toBeVisible(T)
  await chatBox.click({ force: true })
  await orcaPage.keyboard.type('offer-next please')
  await orcaPage.keyboard.press('Enter')
  await expect(chatRoot.getByText('Next up is step 5').first()).toBeVisible(T)

  const buttons = chatRoot.locator('[data-fleet-next-steps]')
  await expect(buttons).toHaveCount(1, T)
  await expect(buttons.getByRole('button', { name: 'Do step 5' })).toBeVisible(T)
  await expect(buttons.getByRole('button', { name: 'Rebuild the app' })).toBeVisible(T)
  await chatRoot.screenshot({ path: path.join(stubRoot, 'buttons.png') })

  // One Haiku call for the buttons (chat naming makes its own), with the reply and the ask.
  const prompts = readFileSync(logPath, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as { nextStepsPrompt?: string })
    .flatMap((entry) => (entry.nextStepsPrompt ? [entry.nextStepsPrompt] : []))
    .filter((prompt) => prompt.includes('Turn those into buttons'))
  expect(prompts).toHaveLength(1)
  expect(prompts[0]).toContain('offer-next please')

  await buttons.getByRole('button', { name: 'Do step 5' }).click()
  await expect(chatRoot.getByText('Do step 5', { exact: true })).toBeVisible(T)
  await expect(chatRoot.getByText('Stub reply.').first()).toBeVisible(T)
  // The used button goes; the reply after it offers nothing, so the unused one stays.
  await expect(buttons.getByRole('button', { name: 'Do step 5' })).toHaveCount(0, T)
  await expect(buttons.getByRole('button', { name: 'Rebuild the app' })).toBeVisible(T)
  await chatRoot.screenshot({ path: path.join(stubRoot, 'sent.png') })
  console.log(`screenshots in ${stubRoot}`)
})
