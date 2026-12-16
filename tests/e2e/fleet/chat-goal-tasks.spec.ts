import { execFile } from 'node:child_process'
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (fleet/plans/tasks-in-chat.md, phases 1 to 3): the chat's goal line names the
// task the chat works on, and opens the goal's tasks in place: a task's handoff note and a
// decision's answer box open there, and the chat stays on screen. The agent's `orca fleet-tasks`
// calls show as task cards in the transcript, and the task key shows on the chat's tab. A fake `claude` answers "Stub reply.".

const run = promisify(execFile)
const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-chat-tasks-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

type CliTask = { key: string; status?: { label: string } }
type CliGoal = { id: string }

test('the goal line shows the task the chat is on and lists the goal tasks in place', async ({
  orcaPage,
  electronApp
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
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)

  // The planning chat.
  await orcaPage.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await orcaPage
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const chat = orcaPage.locator('[data-native-chat-root="true"]').last()
  const chatBox = chat.getByRole('textbox')
  await expect(chatBox).toBeVisible(T)
  await chatBox.click({ force: true })
  await orcaPage.keyboard.type('plan the icon')
  await orcaPage.keyboard.press('Enter')
  await expect(chat.getByText('Stub reply.')).toHaveCount(1, T)

  const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
  const { repoId, chatId } = await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    const worktree = Object.values(state.worktreesByRepo)
      .flat()
      .find((w) => w.id === id)
    const tab = (state.unifiedTabsByWorktree[id] ?? []).find(
      (entry) => entry.contentType === 'agent-session'
    )
    return { repoId: worktree?.repoId ?? '', chatId: tab?.entityId ?? '' }
  })
  expect(chatId).not.toBe('')
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('ORCA_'))
  )
  const cli = async (...args: string[]): Promise<string> => {
    const out = await run(
      process.execPath,
      [path.join(process.cwd(), 'out', 'cli', 'index.js'), 'fleet-tasks', ...args],
      { env: { ...env, ORCA_USER_DATA_PATH: userDataPath, ORCA_AGENT_SESSION_ID: chatId } }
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

  const made: { result: CliGoal } = JSON.parse(
    await cli(
      'goals',
      'create',
      '--name',
      'Icon',
      '--description',
      'Plan: docs/plans/icon.md',
      '--json'
    )
  )
  const goalId = made.result.id
  const a = await create('--title', 'Icon phase A: Shapes', '--labels', 'phase', '--goal', goalId)
  const b = await create('--title', 'Icon phase B: Colors', '--labels', 'phase', '--goal', goalId)
  const q = await create(
    '--title',
    'Decide: round or square?',
    '--labels',
    'decision',
    '--goal',
    goalId,
    '--body',
    'Options: (1) round; (2) square. Recommendation: (1).'
  )
  await cli('finish', a, '--source', repoId, '--handoff', 'Shapes are in; colors next.')
  await cli('update', b, '--source', repoId, '--status', 'In progress')

  // The goal line names the task this chat works on.
  const goalLine = chat.locator(`[data-forca-chat-goal="${goalId}"]`)
  await expect(goalLine.locator(`[data-forca-chat-now="${b}"]`)).toBeVisible(T)
  await expect(goalLine.getByText('B · Colors')).toBeVisible()
  // Phase 3: the key shows on the chat's tab and on its sidebar row.
  await expect(orcaPage.locator(`[data-forca-chat-task-key="${b}"]`)).toHaveCount(2, T)
  await orcaPage.screenshot({ path: '/tmp/forca-chat-now-chip.png' })

  // A click opens the goal's tasks right here; the chat stays.
  await goalLine.click()
  const list = chat.locator(`[data-forca-chat-goal-tasks="${goalId}"]`)
  await expect(list.getByText('this chat · now')).toBeVisible(T)
  await expect(list.locator(`[data-forca-chat-task="${q}"]`)).toBeVisible()
  await list.locator(`[data-forca-chat-task="${a}"]`).click()
  await expect(list.getByText('Shapes are in; colors next.')).toBeVisible(T)
  await expect(chatBox).toBeVisible()
  await orcaPage.screenshot({ path: '/tmp/forca-chat-task-list.png' })

  // A decision is answered in place.
  await list.locator(`[data-forca-chat-task="${q}"]`).click()
  const box = list.locator('[data-forca-decision-answer]')
  await box.getByRole('button', { name: /round/ }).first().click()
  await box.getByRole('button', { name: 'Answer', exact: true }).click()
  await expect(list.locator(`[data-forca-chat-task="${q}"]`)).toHaveCount(0, T)
  await expect(chatBox).toBeVisible()
  await goalLine.click()

  // Phase 2: the agent's task calls show as cards. The real CLI makes the outputs; the fake agent
  // replays them as its own Bash calls.
  const finishB = ['finish', b, '--source', repoId, '--handoff', 'Colors are in.']
  const askQ = [
    'create',
    '--tracker',
    'local',
    '--source',
    repoId,
    '--labels',
    'decision',
    '--goal',
    goalId,
    '--title',
    'Decide: matte or gloss?',
    '--body',
    'Options: (1) matte; (2) gloss.'
  ]
  const calls = [
    {
      command: `orca fleet-tasks ${askQ.map((w) => JSON.stringify(w)).join(' ')}`,
      output: await cli(...askQ)
    },
    {
      command: `orca fleet-tasks ${finishB.map((w) => JSON.stringify(w)).join(' ')}`,
      output: await cli(...finishB)
    }
  ]
  await chatBox.click({ force: true })
  await orcaPage.keyboard.type(`run-calls ${Buffer.from(JSON.stringify(calls)).toString('base64')}`)
  await orcaPage.keyboard.press('Enter')
  const asked = chat.locator('[data-forca-task-event="asked"]')
  const finished = chat.locator('[data-forca-task-event="finished"]')
  await expect(asked.getByText('Decide: matte or gloss?')).toBeVisible(T)
  await expect(finished.getByText(b)).toBeVisible()
  await finished.getByRole('button').first().click()
  await expect(finished.getByText('Colors are in.')).toBeVisible(T)
  await asked.getByRole('button').first().click()
  await expect(asked.locator('[data-forca-decision-answer]')).toBeVisible(T)
  await orcaPage.screenshot({ path: '/tmp/forca-chat-task-cards.png' })
})
