import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect } from '@stablyai/playwright-test'
import type { Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'
import { makeSecondProject, turnSpacesOn } from './spaces-e2e-setup'
import { startBoxInput, startBoxList } from './start-box-e2e'

// Forca fork only (fleet/plans/child-workspaces.md, step 1): start a task in a new child workspace
// with no form. ⌃Enter in the Start box, or "+" on the sidebar's Child workspaces header.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-child-workspaces-'))
const stubLog = path.join(stubRoot, 'claude-stub.jsonl')
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(stubLog)} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

const T = { timeout: 30_000 }

async function setUp(page: Page): Promise<string> {
  await waitForSessionReady(page)
  await dismissSetupScriptPrompts(page)
  await waitForActiveWorktree(page)
  await turnSpacesOn(page)
  await page.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)
  const parentId = await page.evaluate(() => window.__store!.getState().activeWorktreeId ?? '')
  expect(parentId).not.toBe('')
  return parentId
}

type ChildFacts = {
  id: string
  branch: string
  displayName: string
  parent: string
  path: string
  repoId: string
}

async function activeChild(page: Page, parentId: string): Promise<ChildFacts> {
  await expect
    .poll(() => page.evaluate(() => window.__store!.getState().activeWorktreeId ?? ''), T)
    .not.toBe(parentId)
  return page.evaluate(() => {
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
      path: worktree?.path ?? '',
      repoId: worktree?.repoId ?? ''
    }
  })
}

function workspacePath(page: Page, id: string): Promise<string> {
  return page.evaluate(
    (worktreeId) =>
      Object.values(window.__store!.getState().worktreesByRepo)
        .flat()
        .find((w) => w.id === worktreeId)?.path ?? '',
    id
  )
}

const head = (cwd: string) => execFileSync('git', ['rev-parse', 'HEAD'], { cwd }).toString().trim()

/** The child left nothing behind: its row, its folder and its branch are gone, and the parent is
 *  the active workspace again. */
async function expectChildGone(
  page: Page,
  parentId: string,
  parentPath: string,
  child: ChildFacts
): Promise<void> {
  await expect(page.locator(`[data-forca-space-child="${child.id}"]`)).toHaveCount(0, T)
  await expect.poll(() => existsSync(child.path), T).toBe(false)
  await expect
    .poll(
      () =>
        execFileSync('git', ['branch', '--list', child.branch], { cwd: parentPath })
          .toString()
          .trim(),
      T
    )
    .toBe('')
  await expect
    .poll(() => page.evaluate(() => window.__store!.getState().activeWorktreeId ?? ''), T)
    .toBe(parentId)
}

/** Turns the command box (the Start box's chat input) on or off, as its Settings switch does. */
async function setCommandBox(page: Page, on: boolean): Promise<void> {
  await page.evaluate((value) => {
    const hook: unknown = Reflect.get(window, '__forcaCommandBox')
    if (typeof hook === 'object' && hook !== null && 'setOn' in hook) {
      const setOn: unknown = hook.setOn
      if (typeof setOn === 'function') {
        setOn(value)
      }
    }
  }, on)
}

// ⌃Enter works the same in both of the box's inputs: the command box's chat input (the default)
// and the plain search field it replaces when switched off (FOR-459).
for (const commandBox of [true, false]) {
  const input = commandBox ? 'the chat input' : 'the plain field'
  test(`⌃Enter in the Start box (${input}) starts the task in a new child, named after it`, async ({
    orcaPage
  }) => {
    // Making a worktree, running its setup and starting the fake Claude takes well over the default.
    test.setTimeout(150_000)
    const parentId = await setUp(orcaPage)
    const parentPath = await workspacePath(orcaPage, parentId)
    await setCommandBox(orcaPage, commandBox)

    const box = orcaPage.getByTestId('sidebar-start-box')
    await box.click()
    await expect(startBoxList(orcaPage).list).toBeVisible(T)
    // While the box is open it hints at ⌃ for a child.
    await expect(box.getByText('⌃', { exact: true })).toBeVisible(T)
    await expect(await startBoxInput(orcaPage)).toBeFocused(T)
    await expect(startBoxList(orcaPage).list.getByTestId('command-box-composer')).toHaveCount(
      commandBox ? 1 : 0
    )
    await (await startBoxInput(orcaPage)).fill('try the new icon set on the sidebar')
    await expect(
      startBoxList(orcaPage)
        .list.getByText(/^Ask Claude/)
        .first()
    ).toBeVisible(T)
    await orcaPage.keyboard.press('Control+Enter')
    await dismissSetupScriptPrompts(orcaPage)

    const child = await activeChild(orcaPage, parentId)
    expect(child.parent).toBe(parentId)
    expect(child.displayName).toBe('try the new icon set')
    expect(child.branch).toMatch(/try-the-new-icon-set-[0-9a-z]{4}$/)
    // It starts from the parent's last commit, not the repo's default base.
    expect(head(child.path)).toBe(head(parentPath))

    // The chat opens in the child with the task, plus the line asking the agent to commit.
    const chat = orcaPage.locator('[data-native-chat-root="true"]').last()
    await expect(chat.getByText('Stub reply.')).toHaveCount(1, T)
    await expect(chat.getByText(/try the new icon set on the sidebar/).first()).toBeVisible(T)
    await expect(chat.getByText(/Commit your work when you finish\./).first()).toBeVisible(T)
    await orcaPage.screenshot({
      path: `/tmp/forca-child-workspaces-ctrl-enter-${commandBox ? 'chat' : 'field'}.png`
    })
  })
}

// The whole loop (step 7): "+" → type → a child from the parent's last commit → its commit →
// "1 to merge" and "1 to finish" → preview → merge with the parent dirty in another file → gone.
test('a child row says what it has to finish, and Merge brings it back', async ({ orcaPage }) => {
  // Making a worktree, running its setup and starting the fake Claude takes well over the default.
  test.setTimeout(150_000)
  const parentId = await setUp(orcaPage)
  const parentPath = await workspacePath(orcaPage, parentId)
  const parentStart = head(parentPath)
  // An edit the parent has not committed stays there; the child says so when it starts.
  writeFileSync(path.join(parentPath, 'scratch.txt'), 'not committed\n')

  const { list } = startBoxList(orcaPage)
  await orcaPage.getByTestId('forca-new-child').click()
  const input = await startBoxInput(orcaPage)
  await expect(input).toBeFocused(T)
  await input.fill('tidy the readme wording')
  await expect(list.getByText(/^Ask Claude/).first()).toBeVisible(T)
  await orcaPage.keyboard.press('Enter')
  await dismissSetupScriptPrompts(orcaPage)
  const child = await activeChild(orcaPage, parentId)
  // A new branch from the parent's last commit, without the parent's loose edit.
  expect(head(child.path)).toBe(parentStart)
  expect(existsSync(path.join(child.path, 'scratch.txt'))).toBe(false)
  await expect(
    orcaPage.getByText(/^Started from the last commit\. \d+ edited files? stayed in /)
  ).toBeVisible(T)
  const chat = orcaPage.locator('[data-native-chat-root="true"]').last()
  await expect(chat.getByText('Stub reply.')).toHaveCount(1, T)

  // The agent's commit: the row counts it and offers Merge; the parent row says 1 to finish.
  writeFileSync(path.join(child.path, 'README-tidy.md'), 'tidier\n')
  const gitIn = (cwd: string, ...args: string[]) =>
    execFileSync('git', ['-c', 'user.email=e2e@example.com', '-c', 'user.name=E2E', ...args], {
      cwd
    })
  gitIn(child.path, 'add', 'README-tidy.md')
  gitIn(child.path, '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'Tidy the readme')
  await orcaPage.evaluate(() => window.dispatchEvent(new Event('focus')))
  const row = orcaPage.locator(`[data-forca-space-child="${child.id}"]`)
  await expect(row.locator('[data-forca-child-word]').first()).toHaveText('1 to merge', T)
  await expect(
    orcaPage.locator(`[data-forca-space-workspace="${parentId}"] [data-forca-parent-finish]`)
  ).toHaveText('1 to finish', T)
  await orcaPage.screenshot({ path: '/tmp/forca-child-workspaces-to-merge.png' })

  // Inside the child, its pane head shows the way back and the same button, with the count.
  const paneHead = orcaPage.locator(`[data-forca-child-pane-finish="${child.id}"]`).first()
  await expect(paneHead.locator('[data-forca-child-finish="merge"]')).toHaveText('Merge · 1', T)
  const childHead = head(child.path)

  // Merge opens the preview. The parent's edit in another file does not stop it (step 3).
  await row.locator('[data-forca-child-finish="merge"]').first().click()
  const preview = orcaPage.locator(`[data-forca-merge-preview="${child.id}"]`)
  await expect(preview.locator('[data-forca-merge-counts]')).toHaveText(
    '1 commit · 1 file · +1 −0',
    T
  )
  await expect(preview.getByText('Tidy the readme', { exact: true })).toBeVisible(T)
  await expect(preview.locator('[data-forca-merge-file="README-tidy.md"]')).toBeVisible(T)
  await expect(preview.locator('[data-forca-merge-run="merge"]')).toBeFocused(T)
  await orcaPage.screenshot({ path: '/tmp/forca-child-workspaces-merge-preview.png' })
  await orcaPage.keyboard.press('Enter')
  await expect(orcaPage.getByText('Merged 1 commit into', { exact: false })).toBeVisible(T)
  expect(head(parentPath)).toBe(childHead)
  expect(existsSync(path.join(parentPath, 'scratch.txt'))).toBe(true)
  // Then the child goes by itself: back in the parent, worktree and branch removed (step 4).
  await expectChildGone(orcaPage, parentId, parentPath, child)
  await expect(
    orcaPage.locator(`[data-forca-space-workspace="${parentId}"] [data-forca-parent-finish]`)
  ).toHaveCount(0, T)
})

test('the merge preview settles what is in the way: parent edits, then uncommitted files', async ({
  orcaPage
}) => {
  // Making a worktree, running its setup and starting the fake Claude takes well over the default.
  test.setTimeout(150_000)
  const parentId = await setUp(orcaPage)
  const parentPath = await workspacePath(orcaPage, parentId)
  // "Commit and merge" commits as the person; the test repo needs a name to commit with.
  for (const [key, value] of [
    ['user.email', 'e2e@example.com'],
    ['user.name', 'E2E'],
    ['commit.gpgsign', 'false']
  ]) {
    execFileSync('git', ['config', key, value], { cwd: parentPath })
  }

  const { list } = startBoxList(orcaPage)
  await orcaPage.getByTestId('sidebar-start-box').click()
  const input = await startBoxInput(orcaPage)
  await expect(input).toBeFocused(T)
  await input.fill('write the changelog entry')
  await expect(list.getByText(/^Ask Claude/).first()).toBeVisible(T)
  await orcaPage.keyboard.press('Control+Enter')
  await dismissSetupScriptPrompts(orcaPage)
  const child = await activeChild(orcaPage, parentId)
  const chat = orcaPage.locator('[data-native-chat-root="true"]').last()
  await expect(chat.getByText('Stub reply.')).toHaveCount(1, T)

  // The agent left its file uncommitted, and the parent has its own edit in that same file.
  writeFileSync(path.join(child.path, 'CHANGELOG-e2e.md'), '- new entry\n')
  writeFileSync(path.join(parentPath, 'CHANGELOG-e2e.md'), '- my draft\n')
  await orcaPage.evaluate(() => window.dispatchEvent(new Event('focus')))
  const row = orcaPage.locator(`[data-forca-space-child="${child.id}"]`)
  await expect(row.locator('[data-forca-child-word]').first()).toHaveText('Edits to merge', T)

  await row.locator('[data-forca-child-finish="merge"]').first().click()
  const preview = orcaPage.locator(`[data-forca-merge-preview="${child.id}"]`)
  await expect(preview.locator('[data-forca-merge-block="open-parent"]')).toContainText(
    'has edits in CHANGELOG-e2e.md. Commit them first.',
    T
  )
  await expect(preview.locator('[data-forca-merge-run="open-parent"]')).toHaveText(/^Open /, T)
  await orcaPage.screenshot({ path: '/tmp/forca-child-workspaces-merge-blocked.png' })
  await orcaPage.keyboard.press('Escape')
  await expect(preview).toHaveCount(0, T)

  // With the parent's draft gone, the one button commits the child's file and merges it.
  execFileSync('rm', ['-f', path.join(parentPath, 'CHANGELOG-e2e.md')])
  await row.locator('[data-forca-child-finish="merge"]').first().click()
  await expect(preview.locator('[data-forca-merge-block="commit-and-merge"]')).toContainText(
    'Not committed yet: CHANGELOG-e2e.md',
    T
  )
  await preview.locator('[data-forca-merge-run="commit-and-merge"]').click()
  await expect(orcaPage.getByText('Merged 1 commit into', { exact: false })).toBeVisible(T)
  await expectChildGone(orcaPage, parentId, parentPath, child)
  expect(
    execFileSync('git', ['log', '-1', '--format=%s'], { cwd: parentPath }).toString().trim()
  ).toBe('write the changelog entry')
})

test('"+" on Child workspaces opens the Start box set to a child; × starts it here', async ({
  orcaPage
}) => {
  // Making a worktree, running its setup and starting the fake Claude takes well over the default.
  test.setTimeout(150_000)
  const parentId = await setUp(orcaPage)
  const parentName = await orcaPage.evaluate(
    (id) =>
      Object.values(window.__store!.getState().worktreesByRepo)
        .flat()
        .find((w) => w.id === id)?.displayName ?? '',
    parentId
  )

  // The header shows with no children yet, so "+" is always there.
  const plus = orcaPage.getByTestId('forca-new-child')
  await expect(plus).toBeVisible(T)
  await expect(plus).toBeEnabled()
  await plus.click()
  const box = orcaPage.getByTestId('sidebar-start-box')
  const where = orcaPage.getByTestId('sidebar-start-box-where')
  await expect(box).toHaveAttribute('aria-expanded', 'true', T)
  await expect(where).toHaveText(`In a child of ${parentName}`, T)
  await orcaPage.screenshot({ path: '/tmp/forca-child-workspaces-plus.png' })

  // × turns the child off: the box says where a plain view lands again.
  await orcaPage.getByTestId('sidebar-start-box-child-off').click()
  await expect(where).not.toHaveText(`In a child of ${parentName}`, T)
  await expect(orcaPage.getByTestId('sidebar-start-box-child-off')).toHaveCount(0)
  await (await startBoxInput(orcaPage)).focus()
  await orcaPage.keyboard.press('Escape')
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)

  // "+" again, then plain Enter: the chat starts in a child.
  await plus.click()
  await expect(where).toHaveText(`In a child of ${parentName}`, T)
  await expect(await startBoxInput(orcaPage)).toBeFocused(T)
  await (await startBoxInput(orcaPage)).fill('fix the login error message')
  await expect(
    startBoxList(orcaPage)
      .list.getByText(/^Ask Claude/)
      .first()
  ).toBeVisible(T)
  await orcaPage.keyboard.press('Enter')
  await dismissSetupScriptPrompts(orcaPage)
  const child = await activeChild(orcaPage, parentId)
  expect(child.parent).toBe(parentId)
  expect(child.displayName).toBe('fix the login error message')

  // The box forgets "in a child" once it closes.
  await box.click()
  await expect(where).not.toHaveText(/^In a child of/, T)
  await orcaPage.keyboard.press('Escape')

  // The child is listed under the parent's Child workspaces.
  await orcaPage.evaluate((id) => window.__store!.getState().setActiveWorktree(id), parentId)
  await expect(
    orcaPage.locator('[data-forca-space-children]').getByText('fix the login error message')
  ).toBeVisible(T)
  await orcaPage.screenshot({ path: '/tmp/forca-child-workspaces-list.png' })
})

function nameOf(page: Page, id: string): Promise<string> {
  return page.evaluate(
    (worktreeId) =>
      Object.values(window.__store!.getState().worktreesByRepo)
        .flat()
        .find((w) => w.id === worktreeId)?.displayName ?? '',
    id
  )
}

async function startFromPlace(page: Page, parentId: string, placeAttr: string, task: string) {
  await page.evaluate((id) => window.__store!.getState().setActiveWorktree(id), parentId)
  await page.getByTestId('forca-child-places').click()
  await page.locator(`[${placeAttr}]`).click()
  const box = page.getByTestId('sidebar-start-box')
  await expect(box).toHaveAttribute('aria-expanded', 'true', T)
  // The cursor moves into the box's search field once its list has settled.
  await expect(await startBoxInput(page)).toBeFocused(T)
  await (await startBoxInput(page)).fill(task)
  await expect(
    startBoxList(page)
      .list.getByText(/^Ask Claude/)
      .first()
  ).toBeVisible(T)
  await page.keyboard.press('Enter')
  await dismissSetupScriptPrompts(page)
}

test('a child can live in another repo: a new branch there, under this workspace', async ({
  orcaPage
}) => {
  // Making a worktree in a second repo and starting the fake Claude takes well over the default.
  test.setTimeout(150_000)
  const parentId = await setUp(orcaPage)
  const parentName = await nameOf(orcaPage, parentId)
  const siteRepoId = await makeSecondProject(orcaPage, 'site')

  await orcaPage.evaluate((id) => window.__store!.getState().setActiveWorktree(id), parentId)
  await orcaPage.getByTestId('forca-child-places').click()
  const item = orcaPage.locator(`[data-forca-child-place-repo="${siteRepoId}"]`)
  await expect(item).toBeVisible(T)
  await orcaPage.screenshot({ path: '/tmp/forca-child-workspaces-places.png' })
  await orcaPage.keyboard.press('Escape')

  await startFromPlace(
    orcaPage,
    parentId,
    `data-forca-child-place-repo="${siteRepoId}"`,
    'write the landing page copy'
  )
  const child = await activeChild(orcaPage, parentId)
  expect(child.repoId).toBe(siteRepoId)
  expect(child.parent).toBe(parentId)
  expect(child.displayName).toBe('write the landing page copy')
  expect(child.branch).toMatch(/write-the-landing-page-copy-[0-9a-z]{4}$/)
  const chat = orcaPage.locator('[data-native-chat-root="true"]').last()
  await expect(chat.getByText('Stub reply.')).toHaveCount(1, T)
  await expect(chat.getByText(/You were started from/).first()).toBeVisible(T)

  // Back in the parent, the child row says which repo it lives in.
  await orcaPage.evaluate((id) => window.__store!.getState().setActiveWorktree(id), parentId)
  const row = orcaPage.locator(`[data-forca-space-child="${child.id}"]`)
  await expect(row).toBeVisible(T)
  await expect(row.locator('[data-forca-child-place]')).toHaveText(/site/i, T)
  expect(parentName).not.toBe('')
  await orcaPage.screenshot({ path: '/tmp/forca-child-workspaces-other-repo.png' })

  // Its work is finished with a PR in its own repo, not merged here. Loose files are committed
  // first, under the child's name, and its Checks panel opens on the Create PR flow.
  for (const [key, value] of [
    ['user.email', 'e2e@example.com'],
    ['user.name', 'E2E'],
    ['commit.gpgsign', 'false']
  ]) {
    execFileSync('git', ['config', key, value], { cwd: child.path })
  }
  writeFileSync(path.join(child.path, 'landing.md'), '# Welcome\n')
  await orcaPage.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(row.locator('[data-forca-child-word]').first()).toHaveText('Edits', T)
  const createPr = row.locator('[data-forca-child-finish="create-pr"]').first()
  await expect(createPr).toHaveText('Commit and create PR', T)
  await expect(row.locator('[data-forca-child-finish="merge"]')).toHaveCount(0)
  await createPr.click()
  await expect
    .poll(
      () =>
        execFileSync('git', ['log', '-1', '--format=%s'], { cwd: child.path }).toString().trim(),
      T
    )
    .toBe('write the landing page copy')
  await expect
    .poll(
      () =>
        orcaPage.evaluate(() => {
          const state = window.__store!.getState()
          return `${state.activeWorktreeId}|${state.rightSidebarOpen}|${state.rightSidebarTab}`
        }),
      T
    )
    .toBe(`${child.id}|true|checks`)
  // With the files committed, the child's own head offers plain Create PR with the count.
  await expect(
    orcaPage
      .locator(`[data-forca-child-pane-finish="${child.id}"] [data-forca-child-finish="create-pr"]`)
      .first()
  ).toHaveText('Create PR · 1', T)
  await orcaPage.screenshot({ path: '/tmp/forca-child-workspaces-create-pr.png' })
})

test('a child can be a folder as it is: no branch, its files untouched', async ({ orcaPage }) => {
  // Adding a folder project and starting the fake Claude takes well over the default.
  test.setTimeout(150_000)
  const parentId = await setUp(orcaPage)
  const folder = path.join(mkdtempSync(path.join(os.tmpdir(), 'forca-child-folder-')), 'notes')
  execFileSync('mkdir', ['-p', folder])
  writeFileSync(path.join(folder, 'ideas.md'), '# ideas\n')
  const repoId = await orcaPage.evaluate(
    async (dir) => (await window.__store!.getState().addRepoPath(dir, 'folder'))?.id ?? '',
    folder
  )
  expect(repoId).not.toBe('')
  // The folder's workspace shows up in the store a moment after the project is added.
  await expect
    .poll(
      () =>
        orcaPage.evaluate(
          (id) => window.__store!.getState().worktreesByRepo[id]?.[0]?.id ?? '',
          repoId
        ),
      T
    )
    .not.toBe('')
  const folderId = await orcaPage.evaluate(
    (id) => window.__store!.getState().worktreesByRepo[id]?.[0]?.id ?? '',
    repoId
  )

  await startFromPlace(
    orcaPage,
    parentId,
    `data-forca-child-place-folder="${folderId}"`,
    'sort these ideas by theme'
  )
  const child = await activeChild(orcaPage, parentId)
  expect(child.id).toBe(folderId)
  expect(child.parent).toBe(parentId)
  const chat = orcaPage.locator('[data-native-chat-root="true"]').last()
  await expect(chat.getByText('Stub reply.')).toHaveCount(1, T)
  expect(readdirSync(folder)).toEqual(['ideas.md'])

  // Its agent stopped with nothing asked: the child's own header shows Done; it closes its tabs and
  // takes it off the list (step 4). The folder is its own space, so the parent's row is not on screen.
  const done = orcaPage.locator(
    `[data-forca-child-pane-finish="${folderId}"] [data-forca-child-finish="done"]`
  )
  await expect(done).toHaveText('Done', T)
  await done.click()
  await expect(done).toHaveCount(0, T)
  await expect
    .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeWorktreeId), T)
    .toBe(parentId)
  await expect(orcaPage.locator(`[data-forca-space-child="${folderId}"]`)).toHaveCount(0, T)
  await expect
    .poll(
      () =>
        orcaPage.evaluate(
          (id) => window.__store!.getState().worktreeLineageById[id]?.parentWorktreeId ?? '',
          folderId
        ),
      T
    )
    .toBe('')
  await expect
    .poll(
      () =>
        orcaPage.evaluate(
          (id) => (window.__store!.getState().unifiedTabsByWorktree[id] ?? []).length,
          folderId
        ),
      T
    )
    .toBe(0)
  expect(existsSync(folder)).toBe(true)
  expect(readdirSync(folder)).toEqual(['ideas.md'])
})

test('Throw away removes a child Forca made, after asking once', async ({ orcaPage }) => {
  // Making a worktree, running its setup and starting the fake Claude takes well over the default.
  test.setTimeout(150_000)
  const parentId = await setUp(orcaPage)
  const parentPath = await workspacePath(orcaPage, parentId)
  const parentHead = head(parentPath)
  const { list } = startBoxList(orcaPage)
  await orcaPage.getByTestId('sidebar-start-box').click()
  const input = await startBoxInput(orcaPage)
  await expect(input).toBeFocused(T)
  await input.fill('try a darker sidebar')
  await expect(list.getByText(/^Ask Claude/).first()).toBeVisible(T)
  await orcaPage.keyboard.press('Control+Enter')
  await dismissSetupScriptPrompts(orcaPage)
  const child = await activeChild(orcaPage, parentId)
  const chat = orcaPage.locator('[data-native-chat-root="true"]').last()
  await expect(chat.getByText('Stub reply.')).toHaveCount(1, T)

  // A commit the person decides they don't want.
  writeFileSync(path.join(child.path, 'dark.css'), 'body { color: #000 }\n')
  execFileSync('git', ['add', 'dark.css'], { cwd: child.path })
  execFileSync(
    'git',
    [
      '-c',
      'user.email=e2e@example.com',
      '-c',
      'user.name=E2E',
      '-c',
      'commit.gpgsign=false'
    ].concat(['commit', '-q', '-m', 'Darker sidebar']),
    { cwd: child.path }
  )
  await orcaPage.evaluate(() => window.dispatchEvent(new Event('focus')))
  const row = orcaPage.locator(`[data-forca-space-child="${child.id}"]`)
  await expect(row.locator('[data-forca-child-word]').first()).toHaveText('1 to merge', T)

  await row.locator('button').first().click({ button: 'right' })
  await orcaPage.locator('[data-forca-child-throw-away]').click()
  const dialog = orcaPage.locator(`[data-forca-throw-away="${child.id}"]`)
  await expect(dialog).toContainText('1 commit will be lost.', T)
  await dialog.locator('[data-forca-throw-away-confirm]').click()
  await expectChildGone(orcaPage, parentId, parentPath, child)
  // The parent never got the thrown-away commit.
  expect(head(parentPath)).toBe(parentHead)
})

/** The workspace a child hangs under, or '' at the top level. */
function parentOf(page: Page, id: string): Promise<string> {
  return page.evaluate(
    (childId) => window.__store!.getState().worktreeLineageById[childId]?.parentWorktreeId ?? '',
    id
  )
}

test('the workspace menu: New child at the top, and Move under… with None', async ({
  orcaPage
}) => {
  // Making a worktree, running its setup and starting the fake Claude takes well over the default.
  test.setTimeout(150_000)
  const parentId = await setUp(orcaPage)
  const parentName = await orcaPage.evaluate(
    (id) => window.__store!.getState().getKnownWorktreeById(id)?.displayName ?? '',
    parentId
  )

  // Right-click the workspace: New child comes first; the old "Parent & Children" submenu is gone.
  await orcaPage.locator(`[data-forca-space-workspace="${parentId}"]`).first().click({
    button: 'right'
  })
  const newChild = orcaPage.locator('[data-forca-menu-new-child]')
  await expect(newChild).toBeVisible(T)
  await expect(orcaPage.getByRole('menuitem').first()).toHaveText('New child')
  await expect(orcaPage.locator('[data-forca-menu-move-under]')).toBeVisible()
  await expect(orcaPage.getByRole('menuitem', { name: 'Parent & Children' })).toHaveCount(0)
  await orcaPage.screenshot({ path: '/tmp/forca-child-workspaces-menu.png' })

  // New child opens the Start box set to a child of this workspace.
  await newChild.click()
  await expect(orcaPage.getByTestId('sidebar-start-box-where')).toHaveText(
    `In a child of ${parentName}`,
    T
  )
  const input = await startBoxInput(orcaPage)
  await expect(input).toBeFocused(T)
  await input.fill('word the empty state')
  await expect(
    startBoxList(orcaPage)
      .list.getByText(/^Ask Claude/)
      .first()
  ).toBeVisible(T)
  await orcaPage.keyboard.press('Enter')
  await dismissSetupScriptPrompts(orcaPage)
  const child = await activeChild(orcaPage, parentId)
  expect(child.parent).toBe(parentId)
  expect(child.displayName).toBe('word the empty state')

  // Move under… → None: the child goes to the top level.
  const childRow = orcaPage.locator(`[data-forca-space-workspace="${child.id}"]`).first()
  await childRow.click({ button: 'right' })
  await expect(orcaPage.locator('[data-forca-merge-into-parent]')).toHaveText(
    `Merge into ${parentName}`,
    T
  )
  await orcaPage.locator('[data-forca-menu-move-under]').click()
  const none = orcaPage.locator('[data-forca-move-under-none]')
  await expect(none).toBeVisible(T)
  await expect(orcaPage.getByPlaceholder('Search workspaces…')).toBeVisible()
  await orcaPage.screenshot({ path: '/tmp/forca-child-workspaces-move-under.png' })
  await none.click()
  await expect.poll(() => parentOf(orcaPage, child.id), T).toBe('')

  // Move under… → the parent: a child again. With no parent, the picker has no None row.
  await childRow.click({ button: 'right' })
  await expect(orcaPage.locator('[data-forca-menu-move-under]')).toBeVisible(T)
  await expect(orcaPage.locator('[data-forca-merge-into-parent]')).toHaveCount(0)
  await orcaPage.locator('[data-forca-menu-move-under]').click()
  const search = orcaPage.getByPlaceholder('Search workspaces…')
  await expect(search).toBeVisible(T)
  await expect(none).toHaveCount(0)
  await search.fill(parentName)
  await orcaPage.getByRole('option').filter({ hasText: parentName }).first().click()
  await expect.poll(() => parentOf(orcaPage, child.id), T).toBe(parentId)
})

test('Move under… makes a workspace from another repo a child; Remove from list undoes it', async ({
  orcaPage
}) => {
  // Adding a second repo and reading child state takes longer than the default.
  test.setTimeout(120_000)
  const parentId = await setUp(orcaPage)
  const parentName = await nameOf(orcaPage, parentId)
  const notesRepoId = await makeSecondProject(orcaPage, 'notes')
  const notesId = await orcaPage.evaluate(
    (repoId) => window.__store!.getState().worktreesByRepo[repoId]?.[0]?.id ?? '',
    notesRepoId
  )
  expect(notesId).not.toBe('')
  await orcaPage.evaluate((id) => window.__store!.getState().setActiveWorktree(id), notesId)

  // Right-click the other repo's workspace: Move under… → the parent.
  await orcaPage.locator(`[data-forca-space-workspace="${notesId}"]`).first().click({
    button: 'right'
  })
  await orcaPage.locator('[data-forca-menu-move-under]').click()
  const search = orcaPage.getByPlaceholder('Search workspaces…')
  await expect(search).toBeVisible(T)
  await expect(orcaPage.locator('[data-forca-move-under-none]')).toHaveCount(0)
  await search.fill(parentName)
  await orcaPage.getByRole('option').filter({ hasText: parentName }).first().click()
  await expect.poll(() => parentOf(orcaPage, notesId), T).toBe(parentId)

  // In the parent it is a child row that names its repo. Forca did not make it, so its menu
  // offers Remove from list, never Throw away.
  await orcaPage.evaluate((id) => window.__store!.getState().setActiveWorktree(id), parentId)
  const row = orcaPage.locator(`[data-forca-space-child="${notesId}"]`)
  await expect(row).toBeVisible(T)
  await expect(row.locator('[data-forca-child-place]')).toHaveText(/notes/i, T)
  await orcaPage.screenshot({ path: '/tmp/forca-child-workspaces-moved-under.png' })
  await row.click({ button: 'right' })
  await expect(orcaPage.locator('[data-forca-child-throw-away]')).toHaveCount(0)
  await orcaPage.locator('[data-forca-child-remove-from-list]').click()
  await expect.poll(() => parentOf(orcaPage, notesId), T).toBe('')
  await expect(row).toHaveCount(0, T)
  // Only the link went: the workspace and its folder stay.
  expect(await nameOf(orcaPage, notesId)).not.toBe('')
})
