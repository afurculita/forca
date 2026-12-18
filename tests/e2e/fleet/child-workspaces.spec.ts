import { execFileSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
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

test('⌃Enter in the Start box starts the task in a new child, named after it', async ({
  orcaPage
}) => {
  // Making a worktree, running its setup and starting the fake Claude takes well over the default.
  test.setTimeout(150_000)
  const parentId = await setUp(orcaPage)
  const parentPath = await workspacePath(orcaPage, parentId)

  const box = orcaPage.getByTestId('sidebar-start-box')
  await box.click()
  await expect(startBoxList(orcaPage).list).toBeVisible(T)
  // While the box is open it hints at ⌃ for a child.
  await expect(box.getByText('⌃', { exact: true })).toBeVisible(T)
  await expect(await startBoxInput(orcaPage)).toBeFocused(T)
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
  await orcaPage.screenshot({ path: '/tmp/forca-child-workspaces-ctrl-enter.png' })
})

test('a child row says what it has to finish, and Merge brings it back', async ({ orcaPage }) => {
  // Making a worktree, running its setup and starting the fake Claude takes well over the default.
  test.setTimeout(150_000)
  const parentId = await setUp(orcaPage)
  const parentPath = await workspacePath(orcaPage, parentId)
  // An edit the parent has not committed stays there; the child says so when it starts.
  writeFileSync(path.join(parentPath, 'scratch.txt'), 'not committed\n')

  const { list } = startBoxList(orcaPage)
  await orcaPage.getByTestId('sidebar-start-box').click()
  const input = await startBoxInput(orcaPage)
  await expect(input).toBeFocused(T)
  await input.fill('tidy the readme wording')
  await expect(list.getByText(/^Ask Claude/).first()).toBeVisible(T)
  await orcaPage.keyboard.press('Control+Enter')
  await dismissSetupScriptPrompts(orcaPage)
  const child = await activeChild(orcaPage, parentId)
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

  // Today's merge still stops on any parent edit (step 3 narrows that), so clear it first.
  execFileSync('rm', ['-f', path.join(parentPath, 'scratch.txt')])
  await row.locator('[data-forca-child-finish="merge"]').first().click()
  await expect(orcaPage.getByText('Merged 1 commit into', { exact: false })).toBeVisible(T)
  expect(head(parentPath)).toBe(head(child.path))
  await expect(row.locator('[data-forca-child-finish]')).toHaveCount(0, T)
  await expect(
    orcaPage.locator(`[data-forca-space-workspace="${parentId}"] [data-forca-parent-finish]`)
  ).toHaveCount(0, T)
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
})
