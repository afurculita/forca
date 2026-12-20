import { execFile } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only: a plan's or feature's log. An import file brings a feature with its log, the
// feature's page shows the notes oldest first, a note added there reaches the CLI, and a dated
// note from the CLI lands in its place by time.

const run = promisify(execFile)

type CliGoal = { id: string; name: string; log: { body: string; createdAt: string }[] }

test('a feature keeps a log: imported, shown on its page, added from the page and the CLI', async ({
  orcaPage,
  electronApp
}) => {
  const T = { timeout: 30_000 }
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  await waitForActiveWorktree(orcaPage)

  const userDataPath = await electronApp.evaluate(({ app }) => app.getPath('userData'))
  const repoId = await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    const id = state.activeWorktreeId ?? ''
    return (
      Object.values(state.worktreesByRepo)
        .flat()
        .find((w) => w.id === id)?.repoId ?? ''
    )
  })
  expect(repoId).not.toBe('')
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

  const file = path.join(mkdtempSync(path.join(os.tmpdir(), 'forca-goal-log-')), 'tasks.json')
  writeFileSync(
    file,
    JSON.stringify({
      features: [
        {
          key: 'f1',
          name: 'Search',
          log: [
            { body: 'Ranking live', at: '2025-04-01T10:00:00Z' },
            { body: 'Started on ranking', at: '2025-03-14' }
          ]
        }
      ],
      tasks: [{ title: 'Index words', feature: 'f1' }]
    })
  )
  const imported = await cli('import', '--tracker', 'local', '--source', repoId, '--file', file)
  expect(imported).toContain('Log notes added: 2')

  // The feature's page, from the Tasks overview.
  await orcaPage.evaluate(() =>
    window
      .__store!.getState()
      .openTaskPage({ taskSource: 'fleet' }, { recordTasksInteraction: false })
  )
  await orcaPage
    .getByLabel('Plans, features and projects')
    .getByRole('button', { name: /Search/ })
    .click()
  const log = orcaPage.getByRole('region', { name: 'Log' })
  await expect(log.getByText('Started on ranking')).toBeVisible(T)
  const order = async () =>
    log
      .locator('[data-goal-log-body]')
      .allInnerTexts()
      .then((texts) => texts.map((t) => t.trim()))
  await expect.poll(order, T).toEqual(['Started on ranking', 'Ranking live'])

  // A note from the page reaches the CLI.
  await log.getByRole('textbox', { name: 'New log note' }).fill('Typo search next')
  await log.getByRole('button', { name: 'Add note' }).click()
  await expect(log.getByText('Typo search next')).toBeVisible(T)
  const listed: { result: CliGoal['log'] } = JSON.parse(
    await cli('goals', 'log', 'list', 'Search', '--json')
  )
  expect(listed.result.map((entry) => entry.body)).toEqual([
    'Started on ranking',
    'Ranking live',
    'Typo search next'
  ])

  // A dated note from the CLI shows in its place by time.
  await cli('goals', 'log', 'add', 'Search', '--body', 'Spec written', '--at', '2025-03-01')
  await expect
    .poll(order, T)
    .toEqual(['Spec written', 'Started on ranking', 'Ranking live', 'Typo search next'])
})
