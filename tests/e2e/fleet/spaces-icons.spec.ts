import { execFile } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { attachGitRepo } from '../golden-journeys/multi-window/multi-window-golden-steps'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (fleet/plans/spaces-rooms.md, Find icons): Settings › Spaces finds icons for
// projects without one, and Apply saves the picked ones. A fake `claude` answers; no model is called.

const run = promisify(execFile)

const stubRoot = mkdtempSync(path.join(tmpdir(), 'forca-icons-'))
const stubLog = path.join(stubRoot, 'claude-icons.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'icon-ai-stub.cjs')
  )} ${JSON.stringify(stubLog)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

const LOGO_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0f766e"/><circle cx="32" cy="32" r="16" fill="#fde047"/></svg>'

async function makeProject(
  page: Page,
  name: string,
  files: Record<string, string>
): Promise<string> {
  const repoPath = path.join(mkdtempSync(path.join(tmpdir(), 'forca-icons-repo-')), name)
  mkdirSync(repoPath)
  for (const [relativePath, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(repoPath, relativePath)), { recursive: true })
    writeFileSync(path.join(repoPath, relativePath), content)
  }
  const git = (...args: string[]) => run('git', args, { cwd: repoPath })
  await git('init', '-q', '-b', 'main')
  await git('add', '.')
  await git(
    '-c',
    'user.name=e2e',
    '-c',
    'user.email=e2e@example.com',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-qm',
    'init'
  )
  const { repoId } = await attachGitRepo(page, repoPath, 1)
  return repoId
}

async function openSpacesSettings(page: Page): Promise<void> {
  await page.evaluate(() => {
    const state = window.__store!.getState()
    state.openSettingsTarget({ pane: 'appearance', repoId: null })
    state.openSettingsPage()
  })
  await expect(page.locator('[data-settings-sidebar]')).toBeVisible()
  await page
    .locator('[data-settings-sidebar]')
    .getByRole('button', { name: 'Spaces', exact: true })
    .click()
}

type SavedIcon = { type: string; source?: string; name?: string; emoji?: string } | null

function repoIcon(page: Page, repoId: string): Promise<SavedIcon> {
  return page.evaluate((id) => {
    const icon = window.__store!.getState().repos.find((repo) => repo.id === id)?.repoIcon
    if (!icon) {
      return null
    }
    return {
      type: icon.type,
      ...(icon.type === 'image' ? { source: icon.source } : {}),
      ...(icon.type === 'lucide' ? { name: icon.name } : {}),
      ...(icon.type === 'emoji' ? { emoji: icon.emoji } : {})
    }
  }, repoId)
}

test('Find icons suggests icons from a logo file and the README, and Apply saves them', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({ agentCmdOverrides: { claude } })
  }, wrapperPath)
  // Projects that already have an icon are left alone: the seeded ones get an emoji first.
  const seeded = await orcaPage.evaluate(async () => {
    const state = window.__store!.getState()
    for (const repo of state.repos) {
      await state.updateRepo(repo.id, { repoIcon: { type: 'emoji', emoji: '🐋' } })
    }
    return state.repos[0].id
  })

  const logoApp = await makeProject(orcaPage, 'listio', {
    'public/logo.svg': LOGO_SVG,
    'README.md': '# Listio\n\nShared shopping lists.\n'
  })
  const stories = await makeProject(orcaPage, 'storyjamas', {
    'README.md': '# Storyjamas\n\nA bedtime stories generator for kids.\n'
  })
  const podcast = await makeProject(orcaPage, 'pidpadpod', {
    'package.json': '{"name":"pidpadpod","description":"A podcast pad for recording and editing"}',
    'README.md': '# Pidpadpod\n'
  })
  const tenders = await makeProject(orcaPage, 'tender-saas', {
    'README.md': '# Tender SaaS\n\nPublic tender monitoring for small companies.\n'
  })

  await openSpacesSettings(orcaPage)
  await orcaPage.locator('[data-forca-find-icons-button]').click()
  const dialog = orcaPage.locator('[data-forca-find-icons]')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('[data-forca-icon-progress]')).toContainText(
    'Looked at 4 of 4 projects',
    { timeout: 60_000 }
  )
  await expect(dialog.locator(`[data-forca-icon-row="${seeded}"]`)).toHaveCount(0)

  // A logo file in the project comes first, and is picked.
  const logoRow = dialog.locator(`[data-forca-icon-row="${logoApp}"]`)
  await expect(logoRow.locator('[data-forca-icon-choice]').first()).toHaveAttribute(
    'data-forca-icon-choice',
    'Logo'
  )
  await expect(logoRow.locator('[data-forca-icon-why]')).toHaveText(
    'Found public/logo.svg in the project.'
  )
  // A project with only a README gets the AI's icon (picked) and emoji.
  const storyRow = dialog.locator(`[data-forca-icon-row="${stories}"]`)
  await expect(storyRow.locator('[data-forca-icon-choice]')).toHaveCount(3)
  await expect(storyRow.locator('[data-forca-icon-why]')).toHaveText('AI: Stories built from parts')
  // The package.json description reached the model.
  const prompts = readFileSync(stubLog, 'utf8')
  expect(prompts).toContain('A podcast pad for recording and editing')
  expect(prompts).toContain('--model')

  // Pick the emoji for the podcast project; keep the tender project's letter.
  await dialog
    .locator(`[data-forca-icon-row="${podcast}"] [data-forca-icon-choice="Emoji"]`)
    .click()
  await dialog.locator(`[data-forca-icon-row="${tenders}"] [data-forca-icon-choice="Keep"]`).click()
  await expect(dialog.locator('[data-forca-icon-apply]')).toHaveText('Apply 3 icons')
  await orcaPage.setViewportSize({ width: 1280, height: 900 })
  await dialog.screenshot({ path: '/tmp/forca-icons-dialog.png' })

  // Nothing changed before Apply.
  expect(await repoIcon(orcaPage, logoApp)).toBeNull()
  await dialog.locator('[data-forca-icon-apply]').click()
  await expect(dialog).toHaveCount(0)
  await expect.poll(() => repoIcon(orcaPage, logoApp)).toEqual({ type: 'image', source: 'file' })
  await expect.poll(() => repoIcon(orcaPage, stories)).toEqual({ type: 'lucide', name: 'Shapes' })
  await expect.poll(() => repoIcon(orcaPage, podcast)).toEqual({ type: 'emoji', emoji: '🎙️' })
  expect(await repoIcon(orcaPage, tenders)).toBeNull()

  await expect(
    orcaPage.locator(`[data-forca-space-settings-icon="${logoApp}"] img`)
  ).toHaveAttribute('src', /^data:image\/png;base64,/)
  await orcaPage.screenshot({ path: '/tmp/forca-icons-settings.png' })

  // Run again: only the project still without an icon, unless the switch adds the rest.
  await orcaPage.locator('[data-forca-find-icons-button]').click()
  await expect(dialog.locator('[data-forca-icon-row]')).toHaveCount(1)
  await expect(dialog.locator(`[data-forca-icon-row="${tenders}"]`)).toHaveCount(1)
  await dialog.locator('[data-forca-icon-include]').click()
  await expect(dialog.locator(`[data-forca-icon-row="${logoApp}"]`)).toHaveCount(1)
  await dialog.getByRole('button', { name: 'Skip for now', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  expect(await repoIcon(orcaPage, tenders)).toBeNull()
})
