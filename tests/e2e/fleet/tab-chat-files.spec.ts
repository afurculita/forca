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

// Why the button: Settings opens as a tab (FOR-429), and only its Back to app closes the tab.
async function closeSettings(page: Page): Promise<void> {
  await page
    .locator('[data-forca-page-tab="settings"]')
    .getByRole('button', { name: /Back to app/ })
    .first()
    .click()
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

  // Settings: the same picker as the composer. Search, pick Sonnet, then an effort.
  await openSettings(orcaPage)
  const settingsPill = orcaPage.locator('#tab-chat-model [data-tab-chat-model]')
  await expect(settingsPill).toContainText('Haiku')
  await settingsPill.click()
  const picker = orcaPage.locator('[data-tab-chat-picker]')
  await expect(picker.getByRole('tab', { name: 'Claude' })).toBeVisible()
  await picker.locator('[cmdk-input]').fill('sonnet')
  await picker
    .getByRole('option', { name: /Sonnet 4\.6/ })
    .first()
    .click()
  await expect(settingsPill).toContainText('Sonnet 4.6')
  if (!(await picker.isVisible())) {
    await settingsPill.click()
  }
  const effort = picker.getByRole('slider', { name: 'Effort' })
  await expect(effort).not.toHaveAttribute('aria-disabled', 'true')
  await effort.focus()
  for (let step = 0; step < 8; step += 1) {
    if ((await effort.getAttribute('aria-valuetext')) === 'Medium') {
      break
    }
    await effort.press('ArrowRight')
  }
  await expect(effort).toHaveAttribute('aria-valuetext', 'Medium')
  await orcaPage.keyboard.press('Escape')
  await expect(picker).toHaveCount(0)
  await expect(settingsPill).toContainText('Medium')
  if (SCREENSHOTS) {
    await orcaPage.locator('#tab-chat-enabled').scrollIntoViewIfNeeded()
    await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'tab-chat-settings.png') })
  }
  await closeSettings(orcaPage)

  // The choice is saved: after a reload the composer and Settings still show it.
  await orcaPage.reload()
  await waitForSessionReady(orcaPage)
  await openSettings(orcaPage)
  await expect(settingsPill).toContainText('Sonnet 4.6')
  await expect(settingsPill).toContainText('Medium')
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
  await expect(fileWindow.locator('[data-tab-chat-model]')).toHaveAttribute(
    'aria-label',
    /Sonnet 4\.6 Medium/
  )
  await ask(orcaPage, 'What does this file export?')
  await expect(fileWindow.locator('[data-tab-chat-turn="assistant"]')).toContainText(
    'I can see: tabchat-file-marker-7',
    { timeout: 30_000 }
  )
  const fileCall = calls().at(-1)
  expect(fileCall?.prompt).toContain('The person is looking at a file open in the editor.')
  expect(fileCall?.args.join(' ')).toContain('--model sonnet')
  expect(fileCall?.args.join(' ')).toContain('--effort medium')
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
