import { execFile } from 'node:child_process'
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'
import {
  focusLastTerminalPane,
  waitForActiveTerminalManager,
  waitForTerminalOutput
} from '../terminal/layout/terminal-pane-operations'
import { getTerminalContent } from '../terminal/layout/terminal-pane-identity'

// Forca fork only (fleet/plans/tab-chat.md, step 5): a terminal task handed to the room's agent.
// Each command the agent sends there with `orca terminal send` waits for Run, Skip, or Allow the
// rest. Fake `claude` stubs play the quick model and the agent; the test plays the agent's CLI.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const T = { timeout: 30_000 }
const run = promisify(execFile)

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-hand-to-agent-'))
const wrapperPath = path.join(stubRoot, 'claude')
const stubs = path.join(process.cwd(), 'tests', 'e2e', 'fleet')
const node = JSON.stringify(process.execPath)
// Chats speak stream-json; one-shot model calls (the English line) do not.
writeFileSync(
  wrapperPath,
  `#!/bin/sh
case " $* " in
  *" --input-format "*|*" --input-format="*) exec ${node} ${JSON.stringify(path.join(stubs, 'claude-prompts-stub.cjs'))} ${JSON.stringify(path.join(stubRoot, 'chat.jsonl'))} "$@" ;;
  *) exec ${node} ${JSON.stringify(path.join(stubs, 'english-line-stub.cjs'))} ${JSON.stringify(path.join(stubRoot, 'line.jsonl'))} "$@" ;;
esac
`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

async function shot(page: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await page.screenshot({ path: path.join(SCREENSHOTS, `${name}.png`) })
  }
}

test('a handed terminal task asks before each agent command', async ({ electronApp, orcaPage }) => {
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await waitForActiveWorktree(orcaPage)
  await waitForActiveTerminalManager(orcaPage)
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)
  await focusLastTerminalPane(orcaPage)
  await orcaPage.keyboard.type('echo hand-ready-$((6*7))')
  await orcaPage.keyboard.press('Enter')
  await waitForTerminalOutput(orcaPage, '\nhand-ready-42', 20_000)
  await orcaPage.waitForTimeout(300)
  // Startup prompts can take focus while the first command runs.
  await focusLastTerminalPane(orcaPage)

  // A bigger task: the card offers Hand to agent.
  const card = orcaPage.locator('[data-testid="english-line-card"]')
  await orcaPage.keyboard.type('set up postgres locally and run the migrations')
  await expect(orcaPage.locator('[data-testid="english-line-badge"]')).toBeVisible(T)
  await orcaPage.keyboard.press('Enter')
  await expect(card).toHaveAttribute('data-state', 'task', T)
  await card.getByRole('button', { name: 'Hand to agent' }).click()

  // A room chat starts with the task and the terminal's handle, and floats over the terminal.
  await expect(orcaPage.locator('[data-tab-chat-room-window="agent"]')).toBeVisible(T)
  const firstMessage = orcaPage.getByText(/Do this in my terminal/).first()
  await expect(firstMessage).toBeVisible(T)
  const chatRoot = orcaPage.locator('[data-native-chat-root="true"]').last()
  const fullHandle = /term_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/
  let handle = ''
  await expect
    .poll(async () => {
      handle = (await chatRoot.innerText().catch(() => '')).match(fullHandle)?.[0] ?? ''
      return handle
    }, T)
    .not.toBe('')

  const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
  )
  const send = (text: string) =>
    run(
      process.execPath,
      [
        path.join(process.cwd(), 'out', 'cli', 'index.js'),
        'terminal',
        'send',
        '--terminal',
        handle,
        '--text',
        text,
        '--enter',
        '--json'
      ],
      { env: { ...env, ORCA_USER_DATA_PATH: userDataPath } }
    )
  const bar = orcaPage.locator('[data-terminal-approval]')

  // Run: the command waits for the bar, then runs.
  const approved = send('echo approved-$((6*7))')
  await expect(bar).toContainText('echo approved-$((6*7))', T)
  await shot(orcaPage, 'hand-1-approval')
  expect(await getTerminalContent(orcaPage)).not.toContain('approved-42')
  await bar.getByRole('button', { name: 'Run' }).click()
  await approved
  await waitForTerminalOutput(orcaPage, '\napproved-42', 15_000)
  await expect(bar).toHaveCount(0)

  // Skip: nothing is written, and the agent's CLI hears why.
  const skipped = send('echo skipped-$((6*7))').then(
    () => 'sent',
    (error: { stdout?: string; stderr?: string; message: string }) =>
      `${error.stdout ?? ''}${error.stderr ?? ''}${error.message}`
  )
  await expect(bar).toContainText('echo skipped-$((6*7))', T)
  await bar.getByRole('button', { name: 'Skip' }).click()
  expect(await skipped).toContain('skipped this command')
  await orcaPage.waitForTimeout(500)
  expect(await getTerminalContent(orcaPage)).not.toContain('skipped-42')

  // Allow the rest: this one and later ones run without asking.
  const first = send('echo allowed-$((6*7))')
  await expect(bar).toContainText('echo allowed-$((6*7))', T)
  await bar.getByRole('button', { name: 'Allow the rest of this task' }).click()
  await first
  await waitForTerminalOutput(orcaPage, '\nallowed-42', 15_000)
  await send('echo unasked-$((6*7))')
  await waitForTerminalOutput(orcaPage, '\nunasked-42', 15_000)
  await expect(bar).toHaveCount(0)
})
