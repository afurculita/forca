import { execFile } from 'node:child_process'
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (fleet/plans/work-in-forca.md, phase D): a goal a chat plans starts as a draft.
// Its phases cannot start; Send back reaches the planning chat, and Approve lets Start show. The
// finished phase's handoff note is marked on its task page. A fake `claude` answers "Stub reply.".

const run = promisify(execFile)
const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-approve-goal-'))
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
type CliGoal = { id: string; approval: string; planChat: string | null; sentBack: string | null }

test('a planned goal waits for approval, and Send back reaches the chat that planned it', async ({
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
  const goalNow = async (): Promise<CliGoal | undefined> => {
    const parsed: { result: CliGoal[] } = JSON.parse(await cli('goals', 'list', '--json'))
    return parsed.result.find((goal) => goal.id === goalId)
  }

  // Made from the chat, so it is a draft that remembers the chat.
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
  expect(made.result.approval).toBe('draft')
  expect(made.result.planChat).toBe(chatId)
  const a = await create('--title', 'Icon phase A: Shapes', '--labels', 'phase', '--goal', goalId)
  const b = await create('--title', 'Icon phase B: Colors', '--labels', 'phase', '--goal', goalId)
  await cli('update', b, '--source', repoId, '--waits-on', a)

  // Draft: the tag and the box show, and Start does not.
  const row = orcaPage.locator(`[data-forca-sidebar-goal="${goalId}"]`)
  await expect(row.getByText('draft', { exact: true })).toBeVisible({ timeout: 10_000 })
  await expect(row.getByText('A · Shapes')).toBeVisible(T)
  await expect(row.locator('[data-forca-start-phase]')).toHaveCount(0)
  // The chat only planned the phases; they are not under Now and not its task.
  const section = orcaPage.locator('[data-forca-sidebar-work]')
  await expect(section.getByText('Icon phase A: Shapes')).toHaveCount(0)
  const box = row.locator(`[data-forca-goal-approval="${goalId}"]`)
  await orcaPage.screenshot({ path: '/tmp/forca-goal-draft.png' })

  // Send back: the note is saved and the planning chat gets it.
  await box.getByRole('button', { name: 'Send back' }).click()
  await box.getByRole('textbox').fill('Split phase B.')
  await box.getByRole('button', { name: 'Send back' }).click()
  await expect(orcaPage.getByText('The chat that planned it has your note.')).toBeVisible(T)
  await expect(
    chat.getByText('The plan for the goal "Icon" was sent back. Change it:').first()
  ).toBeVisible(T)
  await expect(chat.getByText('Stub reply.')).toHaveCount(2, T)
  await expect.poll(async () => (await goalNow())?.sentBack, T).toBe('Split phase B.')
  await expect(row.getByText('sent back', { exact: true })).toBeVisible(T)
  await expect(box.getByText('Sent back: Split phase B.')).toBeVisible()
  await orcaPage.screenshot({ path: '/tmp/forca-goal-sent-back.png' })

  // The chat asks again; the tag goes back to draft without a reload.
  await cli('goals', 'update', goalId, '--draft')
  await expect(row.getByText('draft', { exact: true })).toBeVisible(T)

  // Approve: the box goes and Start shows on phase A.
  await box.getByRole('button', { name: 'Approve' }).click()
  await expect(
    orcaPage.getByText('Approved. Start the first phase when you are ready.')
  ).toBeVisible(T)
  await expect(box).toHaveCount(0, T)
  await expect(row.locator('[data-forca-start-phase]')).toHaveCount(1, T)
  expect((await goalNow())?.approval).toBe('approved')
  await orcaPage.screenshot({ path: '/tmp/forca-goal-approved.png' })

  // Finish phase A with a handoff note; its task page marks it.
  await cli('finish', a, '--source', repoId, '--handoff', 'Shapes are in; colors next.')
  await row.getByText('A · Shapes').click()
  const note = orcaPage.locator('[data-forca-handoff]')
  await expect(note.getByText('Handoff note')).toBeVisible(T)
  await expect(note.getByText('Shapes are in; colors next.')).toBeVisible()
  await note.scrollIntoViewIfNeeded()
  await note.screenshot({ path: '/tmp/forca-goal-handoff.png' })
})
