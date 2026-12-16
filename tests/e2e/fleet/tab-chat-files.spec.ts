import {
  appendFileSync,
  chmodSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (fleet/plans/tab-chat.md, step 6): the floating tab chat on a file and on a
// diff, and its Settings → Chat UI → Tab chat group. A stub stands in for `claude -p`: it logs
// the prompt and its arguments and names the marker words it saw.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const stubRoot = mkdtempSync(path.join(tmpdir(), 'forca-tab-chat-files-'))
const stubLog = path.join(stubRoot, 'claude-tab-chat.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'tab-chat-stub.cjs')
  )} ${JSON.stringify(stubLog)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

type StubCall = { args: string[]; prompt: string }

function calls(): StubCall[] {
  if (!existsSync(stubLog)) {
    return []
  }
  return readFileSync(stubLog, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as StubCall)
}

async function ask(page: Page, question: string): Promise<void> {
  const input = page.locator('[data-tab-chat-input]')
  await input.fill(question)
  await input.press('Enter')
}

async function openSettings(page: Page): Promise<void> {
  await page.evaluate(() => {
    const state = window.__store!.getState()
    state.openSettingsTarget({ pane: 'chat', repoId: null })
    state.openSettingsPage()
  })
  await expect(page.locator('#tab-chat-enabled')).toBeVisible({ timeout: 15_000 })
}

async function closeSettings(page: Page): Promise<void> {
  await page.evaluate(() => window.__store!.getState().closeSettingsPage())
  await expect(page.locator('[data-settings-sidebar]')).toHaveCount(0)
}

test('the tab chat answers about a file and a diff, and follows its settings', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  const worktree = await orcaPage.evaluate(async (claude) => {
    const state = window.__store!.getState()
    await state.updateSettings({ agentCmdOverrides: { claude } })
    const id = state.activeWorktreeId ?? ''
    const entry = Object.values(state.worktreesByRepo)
      .flat()
      .find((candidate) => candidate.id === id)
    return { id, path: entry?.path ?? '' }
  }, wrapperPath)
  expect(worktree.path).toBeTruthy()

  // Settings: quick answers use Sonnet.
  await openSettings(orcaPage)
  await orcaPage
    .locator('#tab-chat-model')
    .getByRole('radio', { name: 'Sonnet', exact: true })
    .click()
  if (SCREENSHOTS) {
    await orcaPage.locator('#tab-chat-enabled').scrollIntoViewIfNeeded()
    await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'tab-chat-settings.png') })
  }
  await closeSettings(orcaPage)

  // A file: its text reaches the prompt.
  const fileName = 'tabchat-notes.ts'
  writeFileSync(path.join(worktree.path, fileName), "export const note = 'tabchat-file-marker-7'\n")
  await orcaPage.evaluate(
    ({ id, root, name }) => {
      window.__store!.getState().openFile({
        filePath: `${root}/${name}`,
        relativePath: name,
        worktreeId: id,
        language: 'typescript',
        mode: 'edit'
      })
    },
    { id: worktree.id, root: worktree.path, name: fileName }
  )
  await expect(orcaPage.locator('.monaco-editor .view-line').first()).toContainText('tabchat', {
    timeout: 20_000
  })
  await orcaPage.locator('[data-tab-chat-button]:visible').first().click()
  const fileWindow = orcaPage.locator('[data-tab-chat-window="file"]')
  await expect(fileWindow).toBeVisible()
  await expect(fileWindow.locator('[data-tab-chat-model]')).toContainText('Sonnet')
  await ask(orcaPage, 'What does this file export?')
  await expect(fileWindow.locator('[data-tab-chat-turn="assistant"]')).toContainText(
    'I can see: tabchat-file-marker-7',
    { timeout: 30_000 }
  )
  const fileCall = calls().at(-1)
  expect(fileCall?.prompt).toContain('The person is looking at a file open in the editor.')
  expect(fileCall?.args.join(' ')).toContain('sonnet')
  if (SCREENSHOTS) {
    await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'tab-chat-file.png') })
  }
  await fileWindow.locator('[data-tab-chat-close]').click()

  // A diff: the changed lines reach the prompt.
  appendFileSync(path.join(worktree.path, 'README.md'), '\ntabchat-diff-marker-9\n')
  await orcaPage.evaluate(
    ({ id, root }) => {
      window.__store!.getState().openDiff(id, `${root}/README.md`, 'README.md', 'markdown', false)
    },
    { id: worktree.id, root: worktree.path }
  )
  await expect(orcaPage.locator('.monaco-diff-editor')).toBeVisible({ timeout: 20_000 })
  await expect(orcaPage.locator('.modified-in-monaco-diff-editor .view-line').last()).toBeVisible()
  await orcaPage.locator('[data-tab-chat-button]:visible').first().click()
  const diffWindow = orcaPage.locator('[data-tab-chat-window="diff"]')
  await expect(diffWindow).toBeVisible()
  await ask(orcaPage, 'What changed?')
  await expect(diffWindow.locator('[data-tab-chat-turn="assistant"]')).toContainText(
    'I can see: tabchat-diff-marker-9',
    { timeout: 30_000 }
  )
  expect(calls().at(-1)?.prompt).toContain('The person is looking at code changes (a diff).')
  if (SCREENSHOTS) {
    await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'tab-chat-diff.png') })
  }

  // Settings: turning the floating chat off closes it and hides ✦ Ask.
  await openSettings(orcaPage)
  const enabled = orcaPage.locator('#tab-chat-enabled').getByRole('switch')
  await expect(enabled).toHaveAttribute('aria-checked', 'true')
  await enabled.click()
  await expect(enabled).toHaveAttribute('aria-checked', 'false')
  await closeSettings(orcaPage)
  await expect(diffWindow).toHaveCount(0)
  await expect(orcaPage.locator('[data-tab-chat-button]:visible')).toHaveCount(0)

  // And back on.
  await openSettings(orcaPage)
  await enabled.click()
  await expect(enabled).toHaveAttribute('aria-checked', 'true')
  await closeSettings(orcaPage)
  await expect(orcaPage.locator('[data-tab-chat-button]:visible').first()).toBeVisible()
})
