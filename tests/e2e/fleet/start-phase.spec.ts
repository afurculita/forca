import { execFile } from 'node:child_process'
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (fleet/plans/work-in-forca.md, phase B; child-workspaces.md, step 5): Start on the
// next phase in the sidebar opens a new chat in a child workspace, told the task, the plan and the
// last phase's note, and links it to the task. Merging the child finishes the task and offers the
// next phase.
// A fake `claude` (claude-prompts-stub.cjs) answers "Stub reply."; no model is called.

const run = promisify(execFile)
const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-start-phase-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

type CliTask = { key: string; status?: { label: string }; planning?: { chats: string[] } }

test('Start on the next phase opens a child told the plan, and merging it starts the next', async ({
  orcaPage,
  electronApp
}) => {
  // Two children (a worktree, its setup and the fake Claude each) and a merge take well over the
  // default.
  test.setTimeout(180_000)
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

  const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
  const { repoId, worktreeId } = await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    const worktree = Object.values(state.worktreesByRepo)
      .flat()
      .find((w) => w.id === id)
    return { repoId: worktree?.repoId ?? '', worktreeId: id }
  })
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
  )
  const cli = async (...args: string[]): Promise<string> => {
    const out = await run(
      process.execPath,
      [path.join(process.cwd(), 'out', 'cli', 'index.js'), 'fleet-tasks', ...args],
      { env: { ...env, ORCA_USER_DATA_PATH: userDataPath } }
    ).catch((error: { message: string; stdout?: string; stderr?: string }) => {
      throw new Error(`${error.message}\nstdout: ${error.stdout}\nstderr: ${error.stderr}`)
    })
    return out.stdout
  }
  const create = async (...args: string[]): Promise<string> => {
    const out = await cli('create', '--tracker', 'local', '--source', repoId, '--json', ...args)
    const parsed: { result: CliTask } = JSON.parse(out)
    return parsed.result.key
  }
  const show = async (key: string): Promise<CliTask> => {
    const parsed: { result: CliTask } = JSON.parse(
      await cli('show', key, '--source', repoId, '--json')
    )
    return parsed.result
  }

  await cli('goals', 'create', '--name', 'Plan X', '--description', 'Plan: docs/plans/x.md.')
  const a = await create('--title', 'Plan X phase A: Groundwork', '--labels', 'phase')
  await cli('update', a, '--source', repoId, '--goal', 'Plan X')
  // Phase D: finish saves the handoff note; a later comment does not replace it.
  await cli('finish', a, '--source', repoId, '--handoff', 'the model is in place.')
  await cli('comment', 'add', a, '--source', repoId, '--body', 'Thanks.')
  expect((await show(a)).status?.label).toBe('Done')
  const b = await create('--title', 'Plan X phase B: Buttons', '--labels', 'phase')
  await cli('update', b, '--source', repoId, '--goal', 'Plan X', '--waits-on', a)
  const c = await create('--title', 'Plan X phase C: Polish', '--labels', 'phase')
  await cli('update', c, '--source', repoId, '--goal', 'Plan X', '--waits-on', b)

  // The section reads tasks every minute; a reload reads them now.
  await orcaPage.reload()
  await waitForSessionReady(orcaPage)
  await waitForActiveWorktree(orcaPage)
  const section = orcaPage.locator('[data-forca-sidebar-work]')
  await expect(section.getByText('B · Buttons')).toBeVisible(T)
  const startButtons = section.locator('[data-forca-start-phase]')
  await expect(startButtons).toHaveCount(1)
  await orcaPage.screenshot({ path: '/tmp/forca-start-phase-sidebar.png' })

  // Start makes a child of the workspace you are in, and the chat opens there (child-workspaces.md,
  // step 5). The child is a new branch named after the task.
  await startButtons.click()
  await dismissSetupScriptPrompts(orcaPage)
  const childOf = (parentId: string): Promise<string> =>
    orcaPage.evaluate((id) => {
      const state = window.__store!.getState()
      const active = state.activeWorktreeId ?? ''
      return state.worktreeLineageById[active]?.parentWorktreeId === id ? active : ''
    }, parentId)
  await expect.poll(() => childOf(worktreeId), T).not.toBe('')
  const childId = await childOf(worktreeId)
  const child = await orcaPage.evaluate((id) => {
    const worktree = Object.values(window.__store!.getState().worktreesByRepo)
      .flat()
      .find((w) => w.id === id)
    return {
      name: worktree?.displayName ?? '',
      path: worktree?.path ?? ''
    }
  }, childId)
  expect(child.name).toBe(`${b} Plan X phase B: Buttons`)
  await expect
    .poll(
      () =>
        orcaPage.evaluate(
          (id) =>
            (
              Object.values(window.__store!.getState().worktreesByRepo)
                .flat()
                .find((w) => w.id === id)?.linkedItems ?? []
            ).map((item) => item.identifier ?? ''),
          childId
        ),
      T
    )
    .toContain(b)

  // The chat's first message: the task, the goal, the plan and phase A's note.
  const chat = orcaPage.locator('[data-native-chat-root="true"]').last()
  await expect(chat.getByText(`Start ${b}: Plan X phase B: Buttons.`).first()).toBeVisible(T)
  await expect(chat.getByText('Read the plan first: docs/plans/x.md.').first()).toBeVisible()
  await expect(
    chat.getByText(`Handoff from ${a} Plan X phase A: Groundwork:`).first()
  ).toBeVisible()
  await expect(chat.getByText('the model is in place.').first()).toBeVisible()
  await expect(chat.getByText('Stub reply.').first()).toBeVisible(T)

  // The task is in progress and knows its chat, which lives in the child; no Start is left.
  await expect
    .poll(async () => {
      const task = await show(b)
      return [task.status?.label, task.planning?.chats.length ?? 0]
    }, T)
    .toEqual(['In progress', 1])
  const chatId = (await show(b)).planning?.chats[0] ?? ''
  const tabChat = await orcaPage.evaluate(
    (id) =>
      (window.__store!.getState().unifiedTabsByWorktree[id] ?? [])
        .filter((tab) => tab.contentType === 'agent-session')
        .map((tab) => tab.entityId),
    childId
  )
  expect(tabChat).toContain(chatId)
  await expect(startButtons).toHaveCount(0, T)
  await orcaPage.screenshot({ path: '/tmp/forca-start-phase-started.png' })

  // The agent's commit. The task page offers its child, and its Work panel the same word and
  // button as the child's row.
  writeFileSync(path.join(child.path, 'buttons.md'), 'buttons\n')
  const gitIn = (cwd: string, ...args: string[]) =>
    run('git', ['-c', 'user.email=e2e@example.com', '-c', 'user.name=E2E', ...args], { cwd })
  await gitIn(child.path, 'add', 'buttons.md')
  await gitIn(child.path, '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'Add buttons')
  await section.getByText('B · Buttons').click()
  await expect(orcaPage.locator('[data-forca-task-start="open-child"]')).toHaveText('Open child', T)
  await orcaPage.evaluate(() => window.dispatchEvent(new Event('focus')))
  const work = orcaPage.locator(`[data-forca-task-work="${childId}"]`)
  await expect(work.locator('[data-forca-child-word]')).toHaveText('1 to merge', T)
  await expect(work.locator('[data-forca-child-finish="merge"]')).toHaveText('Merge · 1', T)
  await orcaPage.screenshot({ path: '/tmp/forca-start-phase-task-page.png' })

  // Merging into the default-branch checkout finishes the task, and the toast offers phase C.
  await work.locator('[data-forca-child-finish="merge"]').click()
  const preview = orcaPage.locator(`[data-forca-merge-preview="${childId}"]`)
  await expect(preview.locator('[data-forca-merge-run="merge"]')).toBeFocused(T)
  await orcaPage.keyboard.press('Enter')
  await expect(orcaPage.getByText('Merged 1 commit into', { exact: false })).toBeVisible(T)
  await expect.poll(async () => (await show(b)).status?.label, T).toBe('Done')
  const startNext = orcaPage.getByRole('button', {
    name: `Start next: ${c} Plan X phase C: Polish`
  })
  await expect(startNext).toBeVisible(T)
  await orcaPage.screenshot({ path: '/tmp/forca-start-phase-next.png' })

  // Start next makes phase C's child under the same parent.
  await startNext.click()
  await dismissSetupScriptPrompts(orcaPage)
  await expect.poll(() => childOf(worktreeId), T).not.toBe('')
  expect(await childOf(worktreeId)).not.toBe(childId)
  await expect.poll(async () => (await show(c)).status?.label, T).toBe('In progress')
})
