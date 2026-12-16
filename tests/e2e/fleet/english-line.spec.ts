import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import {
  focusLastTerminalPane,
  waitForActiveTerminalManager,
  waitForTerminalOutput
} from '../terminal/layout/terminal-pane-operations'
import { getTerminalContent } from '../terminal/layout/terminal-pane-identity'

// Forca fork only (fleet/plans/tab-chat.md, step 4): plain English typed at a shell prompt turns
// into one command that waits for Enter. A fake `claude` answers; no model is called.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

const stubRoot = mkdtempSync(path.join(tmpdir(), 'forca-english-line-'))
const stubLog = path.join(stubRoot, 'claude-english-line.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'english-line-stub.cjs')
  )} ${JSON.stringify(stubLog)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

function promptCount(): number {
  return existsSync(stubLog) ? readFileSync(stubLog, 'utf8').split('\n').filter(Boolean).length : 0
}

async function shot(page: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await page.screenshot({ path: path.join(SCREENSHOTS, `${name}.png`) })
  }
}

test('English at a shell prompt becomes a command that waits for Enter', async ({ orcaPage }) => {
  await waitForSessionReady(orcaPage)
  await waitForActiveTerminalManager(orcaPage)
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({ agentCmdOverrides: { claude } })
  }, wrapperPath)
  await focusLastTerminalPane(orcaPage)
  // A first command proves the shell prompt (and its OSC 133 marks) is up.
  await orcaPage.keyboard.type('echo english-ready-$((6*7))')
  await orcaPage.keyboard.press('Enter')
  await waitForTerminalOutput(orcaPage, '\nenglish-ready-42', 20_000)
  await orcaPage.waitForTimeout(300)
  // Startup prompts can take focus while the first command runs.
  await focusLastTerminalPane(orcaPage)

  const card = orcaPage.locator('[data-testid="english-line-card"]')

  // A short ask: the command is typed in, explained, and not run.
  await orcaPage.keyboard.type('find the 5 biggest files here')
  await expect(orcaPage.locator('[data-testid="english-line-badge"]')).toBeVisible()
  await shot(orcaPage, 'english-1-badge')
  await orcaPage.keyboard.press('Enter')
  await expect(card).toHaveAttribute('data-state', 'command', { timeout: 30_000 })
  await expect(card).toContainText('Prints a marker.')
  await waitForTerminalOutput(orcaPage, 'echo english-not-run-$((6*7))')
  await shot(orcaPage, 'english-2-command')
  await orcaPage.waitForTimeout(800)
  expect(await getTerminalContent(orcaPage)).not.toContain('english-not-run-42')
  // Esc clears the line and the card.
  await orcaPage.keyboard.press('Escape')
  await expect(card).toHaveCount(0)

  // A risky command needs Enter twice.
  await orcaPage.keyboard.type('delete the scratch folder in tmp please')
  await orcaPage.keyboard.press('Enter')
  await expect(card).toHaveAttribute('data-state', 'command', { timeout: 30_000 })
  await expect(card).toContainText('twice')
  await orcaPage.keyboard.press('Enter')
  await expect(card).toContainText('again')
  await shot(orcaPage, 'english-3-risky')
  expect(await getTerminalContent(orcaPage)).not.toContain('english-risky-42')
  await orcaPage.keyboard.press('Enter')
  await waitForTerminalOutput(orcaPage, '\nenglish-risky-42', 15_000)
  await expect(card).toHaveCount(0)

  // A bigger task: the card says so, and "Just give me a command" asks again for one line.
  await orcaPage.keyboard.type('set up postgres locally and run the migrations')
  await orcaPage.keyboard.press('Enter')
  await expect(card).toHaveAttribute('data-state', 'task', { timeout: 30_000 })
  await expect(card).toContainText('Install it, start it')
  await shot(orcaPage, 'english-4-task')
  await card.getByRole('button', { name: 'Just give me a command' }).click()
  await expect(card).toHaveAttribute('data-state', 'command', { timeout: 30_000 })
  await focusLastTerminalPane(orcaPage)
  await orcaPage.keyboard.press('Enter')
  await waitForTerminalOutput(orcaPage, '\nenglish-setup-42', 15_000)

  // Option+Enter sends the line as typed, without asking.
  const asked = promptCount()
  await orcaPage.keyboard.type('frobnicate all the widgets here')
  await orcaPage.keyboard.press('Alt+Enter')
  await waitForTerminalOutput(orcaPage, 'not found: frobnicate', 15_000)
  expect(promptCount()).toBe(asked)

  // A real command is never touched.
  await orcaPage.keyboard.type('echo plain-$((6*7))')
  await orcaPage.keyboard.press('Enter')
  await waitForTerminalOutput(orcaPage, '\nplain-42', 15_000)
  expect(promptCount()).toBe(asked)

  // Settings → Chat UI → Tab chat: with English off, Enter runs an English line as typed.
  await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    state.openSettingsTarget({ pane: 'chat', repoId: null })
    state.openSettingsPage()
  })
  const englishSwitch = orcaPage.locator('#tab-chat-english-line').getByRole('switch')
  await englishSwitch.click()
  await expect(englishSwitch).toHaveAttribute('aria-checked', 'false')
  await orcaPage.evaluate(() => window.__store!.getState().closeSettingsPage())
  await focusLastTerminalPane(orcaPage)
  await orcaPage.keyboard.type('zorblify the gadgets over there')
  await orcaPage.keyboard.press('Enter')
  await waitForTerminalOutput(orcaPage, 'not found: zorblify', 15_000)
  await expect(card).toHaveCount(0)
  expect(promptCount()).toBe(asked)
})
