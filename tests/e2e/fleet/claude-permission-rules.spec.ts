import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'
import { createSeededTestRepo } from '../workspaces/repository-fixtures/seeded-test-repo'
import { cleanupTestRepository } from '../global-teardown'

// Forca fork only: Settings → Agents → "Claude permission rules" edits a project's
// .claude/settings.local.json on disk, keeps the file's other keys, and leaves a broken file alone.

// A fresh repo per test, so the settings files it writes never touch a shared one.
test.use({
  // oxlint-disable-next-line no-empty-pattern -- Playwright fixture signature.
  seededRepoPath: async ({}, provide) => {
    const repoPath = createSeededTestRepo({ publishPath: false })
    try {
      await provide(repoPath)
    } finally {
      cleanupTestRepository(repoPath)
    }
  }
})

/** The rules' "All projects" file must sit in the app's throwaway HOME, never the developer's. */
async function proveClaudeHomeIsIsolated(page: Page, electronHome: string): Promise<void> {
  const userFile = await page.evaluate(async () => {
    const response = await window.api.runtime.call({
      method: 'claudePermissionRules.read',
      params: { scope: 'user' }
    })
    const result =
      response && typeof response === 'object' && 'result' in response ? response.result : null
    const file = result && typeof result === 'object' && 'file' in result ? result.file : null
    return file && typeof file === 'object' && 'path' in file ? String(file.path) : ''
  })
  const realClaudeHome = path.join(os.homedir(), '.claude')
  expect(userFile).not.toBe('')
  expect(userFile.startsWith(`${electronHome}${path.sep}`)).toBe(true)
  expect(userFile.startsWith(realClaudeHome)).toBe(false)
  expect(electronHome.startsWith(os.homedir() + path.sep) || electronHome === os.homedir()).toBe(
    false
  )
}

async function openClaudeRules(page: Page): Promise<void> {
  await page.evaluate(() => {
    const state = window.__store!.getState()
    state.openSettingsTarget({
      pane: 'agents',
      repoId: null,
      sectionId: 'agents-claude-permission-rules'
    })
    state.openSettingsPage()
  })
  await expect(page.getByRole('heading', { name: 'Claude permission rules' }).first()).toBeVisible()
}

test('Claude permission rules edit a project settings.local.json and keep its other keys', async ({
  electronApp,
  orcaPage,
  seededRepoPath
}, testInfo) => {
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  const electronHome = await electronApp.evaluate(({ app }) => app.getPath('home'))
  await proveClaudeHomeIsIsolated(orcaPage, electronHome)

  // Safe from here: every write below goes to the temp repo's .claude folder.
  const settingsDir = path.join(seededRepoPath, '.claude')
  const localFile = path.join(settingsDir, 'settings.local.json')
  mkdirSync(settingsDir, { recursive: true })
  writeFileSync(
    localFile,
    `${JSON.stringify({ model: 'opus', permissions: { allow: [] } }, null, 2)}\n`
  )
  const readLocal = (): { model?: string; permissions?: { allow?: string[] } } =>
    JSON.parse(readFileSync(localFile, 'utf8'))

  const projectName = await orcaPage.evaluate(
    (repoPath) =>
      window.__store!.getState().repos.find((repo) => repo.path === repoPath)?.displayName ?? '',
    seededRepoPath
  )
  expect(projectName).not.toBe('')

  await openClaudeRules(orcaPage)
  // Settings > Agents has another "Where the rules apply" menu, for the rules every agent follows.
  const claudeRules = orcaPage.locator('#agents-claude-permission-rules')
  await claudeRules.getByRole('combobox', { name: 'Where the rules apply' }).click()
  await orcaPage.getByRole('option', { name: projectName, exact: true }).click()
  await claudeRules.getByRole('radio', { name: 'Just me' }).click()
  await expect(claudeRules.getByText(localFile, { exact: true })).toBeVisible()

  const allow = claudeRules.locator('[data-claude-permission-list="allow"]')
  const rule = 'Bash(npm test:*)'
  await allow.getByRole('textbox', { name: 'New Allow rule' }).fill(rule)
  await allow.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(allow.getByText(rule, { exact: true })).toBeVisible()
  await expect.poll(() => readLocal().permissions?.allow ?? []).toEqual([rule])
  expect(readLocal().model).toBe('opus')
  await orcaPage.screenshot({ path: testInfo.outputPath('rule-added.png') })

  await allow.getByRole('button', { name: `Remove ${rule}` }).click()
  await expect(allow.getByText(rule, { exact: true })).toBeHidden()
  await expect.poll(() => readLocal().permissions?.allow ?? []).toEqual([])
  expect(readLocal().model).toBe('opus')

  // A broken file shows its problem, offers no edits, and stays byte-for-byte the same on disk.
  const broken = '{ "model": "opus", "permissions": { "allow": [ }\n'
  writeFileSync(localFile, broken)
  await claudeRules.getByRole('radio', { name: 'Team' }).click()
  await claudeRules.getByRole('radio', { name: 'Just me' }).click()
  await expect(
    claudeRules.getByText('This file is not valid JSON.', { exact: false })
  ).toBeVisible()
  await expect(allow.getByRole('textbox', { name: 'New Allow rule' })).toHaveCount(0)
  await orcaPage.screenshot({ path: testInfo.outputPath('invalid-json.png') })
  expect(readFileSync(localFile, 'utf8')).toBe(broken)
})
