import { execFileSync } from 'node:child_process'
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'
import { closeSettingsTab } from './settings-tab-e2e'

// Forca fork only (fleet/plans/chat-worktrees.md, phase 1): Settings > Agents > Where new chats work.
// "Own worktree" starts a new chat in a child worktree of the workspace it was started from.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-chat-worktrees-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

test('Own worktree starts a new chat in a child worktree', async ({ orcaPage }) => {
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
  const parentId = await orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? '')
  expect(parentId).not.toBe('')

  // The setting, in Settings > Agents.
  await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    state.openSettingsTarget({ pane: 'agents', repoId: null })
    state.openSettingsPage()
  })
  const row = orcaPage.locator('[data-forca-chat-workspace-setting]')
  await expect(row).toBeVisible(T)
  await row.scrollIntoViewIfNeeded()
  const setting = orcaPage.getByRole('radiogroup', { name: 'Where new chats work' })
  await setting.getByRole('radio', { name: 'Own worktree', exact: true }).click()
  await expect
    .poll(() => orcaPage.evaluate(() => window.__store!.getState().settings?.chatWorkspace), T)
    .toBe('own')
  await orcaPage.screenshot({ path: '/tmp/forca-chat-worktrees-setting.png' })
  // Settings is a tab (FOR-429): its own close button closes it.
  await closeSettingsTab(orcaPage)
  await expect(orcaPage.locator('[data-settings-sidebar]')).toHaveCount(0)

  // A new chat from the New tab menu opens in a new worktree, nested under this one.
  await orcaPage.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await orcaPage
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  await dismissSetupScriptPrompts(orcaPage)
  await expect
    .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? ''), T)
    .not.toBe(parentId)
  const child = await orcaPage.evaluate((parent) => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    const worktree = Object.values(state.worktreesByRepo)
      .flat()
      .find((w) => w.id === id)
    return {
      id,
      branch: worktree?.branch ?? '',
      displayName: worktree?.displayName ?? '',
      parent: state.worktreeLineageById[id]?.parentWorktreeId ?? '',
      parentTabs: (state.unifiedTabsByWorktree[parent] ?? []).filter(
        (tab) => tab.contentType === 'agent-session'
      ).length
    }
  }, parentId)
  expect(child.branch).toMatch(/-chat-/)
  expect(child.displayName).toMatch(/^Chat from /)
  expect(child.parent).toBe(parentId)
  expect(child.parentTabs).toBe(0)

  const chat = orcaPage.locator('[data-native-chat-root="true"]').last()
  const chatBox = chat.getByRole('textbox')
  await expect(chatBox).toBeVisible(T)
  await chatBox.click({ force: true })
  await orcaPage.keyboard.type('hello from the child')
  await orcaPage.keyboard.press('Enter')
  await expect(chat.getByText('Stub reply.')).toHaveCount(1, T)
  await expect
    .poll(
      () =>
        orcaPage.evaluate(
          (id) =>
            (window.__store!.getState().unifiedTabsByWorktree[id] ?? []).filter(
              (tab) => tab.contentType === 'agent-session'
            ).length,
          child.id
        ),
      T
    )
    .toBe(1)
  await orcaPage.screenshot({ path: '/tmp/forca-chat-worktrees-child.png' })
})

test('an empty chat moves into its own worktree from the footer, keeping its draft', async ({
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await waitForActiveWorktree(orcaPage)
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude },
      nativeChatComposerDetails: true
    })
  }, wrapperPath)
  const parentId = await orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? '')

  await orcaPage.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await orcaPage
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const chat = orcaPage.locator('[data-native-chat-root="true"]').last()
  const chatBox = chat.getByRole('textbox')
  await expect(chatBox).toBeVisible(T)
  await chatBox.click({ force: true })
  await orcaPage.keyboard.type('keep this draft')

  const menu = orcaPage.locator('[data-forca-chat-workspace-menu]')
  await expect(menu).toBeVisible(T)
  await menu.click()
  await orcaPage.screenshot({ path: '/tmp/forca-chat-worktrees-menu.png' })
  await orcaPage.getByRole('menuitem', { name: /Work in its own worktree/ }).click()
  await dismissSetupScriptPrompts(orcaPage)

  await expect
    .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? ''), T)
    .not.toBe(parentId)
  const moved = await orcaPage.evaluate((parent) => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    const chats = (worktreeId: string) =>
      (state.unifiedTabsByWorktree[worktreeId] ?? []).filter(
        (tab) => tab.contentType === 'agent-session'
      ).length
    return {
      id,
      parent: state.worktreeLineageById[id]?.parentWorktreeId ?? '',
      parentChats: chats(parent)
    }
  }, parentId)
  expect(moved.parent).toBe(parentId)
  expect(moved.parentChats).toBe(0)

  const movedChat = orcaPage.locator('[data-native-chat-root="true"]').last()
  await expect(movedChat.getByRole('textbox')).toHaveText('keep this draft', T)
  await orcaPage.screenshot({ path: '/tmp/forca-chat-worktrees-moved.png' })

  // Once the chat has started it can't move, but it can merge into the workspace it came from.
  await movedChat.getByRole('textbox').click({ force: true })
  await orcaPage.keyboard.press('Enter')
  await expect(movedChat.getByText('Stub reply.')).toHaveCount(1, T)
  await orcaPage.locator('[data-forca-chat-workspace-menu]').click()
  await expect(orcaPage.locator('[data-forca-chat-merge]')).toBeVisible(T)
  await expect(orcaPage.getByRole('menuitem', { name: /Work in its own worktree/ })).toHaveCount(0)
  await orcaPage.screenshot({ path: '/tmp/forca-chat-worktrees-footer-merge.png' })
  await orcaPage.keyboard.press('Escape')
})

test('Merge into the parent moves the parent branch to the chat worktree commits', async ({
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await waitForActiveWorktree(orcaPage)
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude },
      chatWorkspace: 'own'
    })
  }, wrapperPath)
  const parentId = await orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? '')

  await orcaPage.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await orcaPage
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  await dismissSetupScriptPrompts(orcaPage)
  await expect
    .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? ''), T)
    .not.toBe(parentId)
  const paths = await orcaPage.evaluate((parent) => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    return {
      id,
      child: state.getKnownWorktreeById(id)?.path ?? '',
      parent: state.getKnownWorktreeById(parent)?.path ?? ''
    }
  }, parentId)

  // The chat's work: one commit in its worktree.
  const git = (cwd: string, ...args: string[]): string =>
    execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  writeFileSync(path.join(paths.child, 'from-the-chat.txt'), 'hello\n')
  git(paths.child, 'add', 'from-the-chat.txt')
  git(
    paths.child,
    '-c',
    'user.email=test@example.com',
    '-c',
    'user.name=Test',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-q',
    '-m',
    'chat work'
  )
  const childHead = git(paths.child, 'rev-parse', 'HEAD')

  await orcaPage.locator(`[role="option"][data-worktree-id="${paths.id}"]`).first().click({
    button: 'right'
  })
  const merge = orcaPage.locator('[data-forca-merge-into-parent]')
  await expect(merge).toBeVisible(T)
  await orcaPage.screenshot({ path: '/tmp/forca-chat-worktrees-merge-menu.png' })
  await merge.click()
  await expect(orcaPage.getByText(/Merged 1 commit into/)).toBeVisible(T)
  expect(git(paths.parent, 'rev-parse', 'HEAD')).toBe(childHead)
  await expect(orcaPage.getByRole('button', { name: 'Remove worktree' })).toBeVisible(T)
  await orcaPage.screenshot({ path: '/tmp/forca-chat-worktrees-merged.png' })
})

test('an empty chat in its own worktree moves back, and the unused worktree goes', async ({
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await waitForActiveWorktree(orcaPage)
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude },
      nativeChatComposerDetails: true,
      chatWorkspace: 'own'
    })
  }, wrapperPath)
  const parentId = await orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? '')

  await orcaPage.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await orcaPage
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  await dismissSetupScriptPrompts(orcaPage)
  await expect
    .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? ''), T)
    .not.toBe(parentId)
  const child = await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    return { id, path: state.getKnownWorktreeById(id)?.path ?? '' }
  })
  expect(existsSync(child.path)).toBe(true)

  const chatBox = orcaPage.locator('[data-native-chat-root="true"]').last().getByRole('textbox')
  await expect(chatBox).toBeVisible(T)
  await chatBox.click({ force: true })
  await orcaPage.keyboard.type('back to main please')
  await orcaPage.locator('[data-forca-chat-workspace-menu]').click()
  const back = orcaPage.locator('[data-forca-chat-move-back]')
  await expect(back).toBeVisible(T)
  await expect(orcaPage.getByRole('menuitem', { name: /Work in its own worktree/ })).toHaveCount(0)
  await orcaPage.screenshot({ path: '/tmp/forca-chat-worktrees-back-menu.png' })
  await back.click()

  await expect
    .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? ''), T)
    .toBe(parentId)
  const movedBox = orcaPage.locator('[data-native-chat-root="true"]').last().getByRole('textbox')
  await expect(movedBox).toHaveText('back to main please', T)
  await expect
    .poll(
      () =>
        orcaPage.evaluate(
          (id) => Boolean(window.__store!.getState().getKnownWorktreeById(id)),
          child.id
        ),
      T
    )
    .toBe(false)
  await expect.poll(() => existsSync(child.path), T).toBe(false)
  const parentChats = await orcaPage.evaluate(
    (id) =>
      (window.__store!.getState().unifiedTabsByWorktree[id] ?? []).filter(
        (tab) => tab.contentType === 'agent-session'
      ).length,
    parentId
  )
  expect(parentChats).toBe(1)
  await orcaPage.screenshot({ path: '/tmp/forca-chat-worktrees-back.png' })
})

test('a started chat continues in the parent workspace, bringing its conversation', async ({
  electronApp,
  orcaPage
}) => {
  const T = { timeout: 30_000 }
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await waitForActiveWorktree(orcaPage)
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude },
      nativeChatComposerDetails: true,
      chatWorkspace: 'own'
    })
  }, wrapperPath)
  const parentId = await orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? '')

  await orcaPage.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await orcaPage
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  await dismissSetupScriptPrompts(orcaPage)
  await expect
    .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? ''), T)
    .not.toBe(parentId)
  const paths = await orcaPage.evaluate((parent) => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    return {
      id,
      child: state.getKnownWorktreeById(id)?.path ?? '',
      parent: state.getKnownWorktreeById(parent)?.path ?? ''
    }
  }, parentId)
  expect(paths.child).not.toBe('')
  expect(paths.parent).not.toBe('')

  // The chat starts: one prompt, one finished reply.
  const chat = orcaPage.locator('[data-native-chat-root="true"]').last()
  await expect(chat.getByRole('textbox')).toBeVisible(T)
  await chat.getByRole('textbox').click({ force: true })
  await orcaPage.keyboard.type('hello from the chat worktree')
  await orcaPage.keyboard.press('Enter')
  await expect(chat.getByText('Stub reply.')).toHaveCount(1, T)

  // The chat's work: one commit in its worktree, for the merge to bring along.
  const git = (cwd: string, ...args: string[]): string =>
    execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
  writeFileSync(path.join(paths.child, 'continued.txt'), 'hello\n')
  git(paths.child, 'add', 'continued.txt')
  git(
    paths.child,
    '-c',
    'user.email=test@example.com',
    '-c',
    'user.name=Test',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '-q',
    '-m',
    'chat work'
  )
  const childHead = git(paths.child, 'rev-parse', 'HEAD')

  await orcaPage.locator('[data-forca-chat-workspace-menu]').click()
  const back = orcaPage.locator('[data-forca-chat-continue-back]')
  await expect(back).toBeVisible(T)
  await orcaPage.screenshot({ path: '/tmp/forca-continue-menu.png' })
  await back.click()

  await expect
    .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId ?? ''), T)
    .toBe(parentId)
  await expect
    .poll(
      () =>
        orcaPage.evaluate(
          (id) =>
            (window.__store!.getState().unifiedTabsByWorktree[id] ?? []).filter(
              (tab) => tab.contentType === 'agent-session'
            ).length,
          parentId
        ),
      T
    )
    .toBe(1)
  const moved = orcaPage.locator('[data-native-chat-root="true"]').last()
  await expect(moved.getByText('Stub reply.')).toHaveCount(1, T)
  await expect
    .poll(
      () =>
        orcaPage.evaluate(
          (id) => Boolean(window.__store!.getState().getKnownWorktreeById(id)),
          paths.id
        ),
      T
    )
    .toBe(false)
  await expect.poll(() => existsSync(paths.child), T).toBe(false)
  expect(git(paths.parent, 'merge-base', '--is-ancestor', childHead, 'HEAD')).toBe('')

  // The copied conversation lives with the parent folder and points at it, not at the old worktree.
  // The e2e app runs with an isolated HOME and no CLAUDE_CONFIG_DIR, so Claude's home is ~/.claude.
  const home = await electronApp.evaluate(({ app }) => app.getPath('home'))
  const projectsDir = path.join(home, '.claude', 'projects')
  const parentBucket = path.join(projectsDir, paths.parent.replace(/[^a-zA-Z0-9]/g, '-'))
  await expect.poll(() => existsSync(parentBucket), T).toBe(true)
  const copied = readdirSync(parentBucket)
    .filter((name) => name.endsWith('.jsonl'))
    .map((name) => readFileSync(path.join(parentBucket, name), 'utf8'))
  expect(copied.length).toBeGreaterThan(0)
  expect(copied.some((text) => text.includes(paths.parent) && text.includes('Stub reply.'))).toBe(
    true
  )
  expect(copied.some((text) => text.includes(paths.child))).toBe(false)

  // The chat goes on in the parent.
  await moved.getByRole('textbox').click({ force: true })
  await orcaPage.keyboard.type('and now in the parent')
  await orcaPage.keyboard.press('Enter')
  await expect(moved.getByText('Stub reply.')).toHaveCount(2, T)
  await orcaPage.screenshot({ path: '/tmp/forca-continue-done.png' })
})
