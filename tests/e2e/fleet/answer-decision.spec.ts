import { execFile } from 'node:child_process'
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForActiveWorktree, waitForSessionReady } from '../desktop/renderer-probes/store'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (fleet/plans/work-in-forca.md, phase C): a decision a chat asked is answered from
// the sidebar; the answer becomes a comment, the task is done, and the chat gets the answer. One
// asked by nobody is answered on its task page. A fake `claude` answers "Stub reply.".

const run = promisify(execFile)
const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-answer-decision-'))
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
type CliComment = { bodyMarkdown: string }

test('a decision is answered from the sidebar and the chat that asked gets the answer', async ({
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

  // The chat that will ask.
  await orcaPage.getByRole('button', { name: 'New tab', exact: true }).last().click({ force: true })
  await orcaPage
    .getByRole('menuitem', { name: /^Claude(?:\s|$)/ })
    .first()
    .click({ force: true })
  const chat = orcaPage.locator('[data-native-chat-root="true"]').last()
  const chatBox = chat.getByRole('textbox')
  await expect(chatBox).toBeVisible(T)
  const say = async (text: string, replies: number): Promise<void> => {
    await chatBox.click({ force: true })
    await orcaPage.keyboard.type(text)
    await orcaPage.keyboard.press('Enter')
    await expect(chat.getByText('Stub reply.')).toHaveCount(replies, T)
  }
  await say('plan the icon', 1)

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
  const cli = async (fromChat: boolean, ...args: string[]): Promise<string> => {
    const out = await run(
      process.execPath,
      [path.join(process.cwd(), 'out', 'cli', 'index.js'), 'fleet-tasks', ...args],
      {
        env: {
          ...env,
          ORCA_USER_DATA_PATH: userDataPath,
          ...(fromChat ? { ORCA_AGENT_SESSION_ID: chatId } : {})
        }
      }
    ).catch((error: { message: string; stdout?: string; stderr?: string }) => {
      throw new Error(`${error.message}\nstdout: ${error.stdout}\nstderr: ${error.stderr}`)
    })
    return out.stdout
  }
  const create = async (fromChat: boolean, title: string, body: string): Promise<string> => {
    const out = await cli(
      fromChat,
      'create',
      '--tracker',
      'local',
      '--source',
      repoId,
      '--labels',
      'decision',
      '--title',
      title,
      '--body',
      body,
      '--json'
    )
    const parsed: { result: CliTask } = JSON.parse(out)
    return parsed.result.key
  }
  const status = async (key: string): Promise<string | undefined> => {
    const parsed: { result: CliTask } = JSON.parse(
      await cli(false, 'show', key, '--source', repoId, '--json')
    )
    return parsed.result.status?.label
  }
  const comments = async (key: string): Promise<string[]> => {
    const parsed: { result: CliComment[] } = JSON.parse(
      await cli(false, 'comment', 'list', key, '--source', repoId, '--json')
    )
    return parsed.result.map((comment) => comment.bodyMarkdown)
  }

  const icon = await create(
    true,
    'Decide: which icon?',
    'Options: (1) the orca; (2) a wave. Recommendation: (2).'
  )
  const ship = await create(false, 'Decide: ship on Friday?', 'Nobody asked this one in a chat.')

  // Main announces the CLI's changes, so the sidebar shows both decisions without waiting.
  const iconRow = orcaPage.locator(`[data-forca-sidebar-decision="${icon}"]`)
  await expect(iconRow).toBeVisible({ timeout: 10_000 })
  await iconRow.getByRole('button', { name: 'Answer', exact: true }).click()
  const box = iconRow.locator('[data-forca-decision-answer]')
  await expect(box.getByText('recommended')).toBeVisible(T)
  await box.getByRole('button', { name: /a wave/ }).click()
  await expect(box.getByRole('textbox')).toHaveValue('(2) a wave')
  await orcaPage.screenshot({ path: '/tmp/forca-answer-sidebar.png' })
  await box.getByRole('button', { name: 'Answer', exact: true }).click()

  await expect(orcaPage.getByText('The chat that asked has your answer.')).toBeVisible(T)
  await expect(chat.getByText(`Answer to ${icon} (Decide: which icon?):`).first()).toBeVisible(T)
  await expect(chat.getByText('Stub reply.')).toHaveCount(2, T)
  await expect.poll(() => status(icon), T).toBe('Done')
  expect(await comments(icon)).toContain('Answer: (2) a wave')
  await expect(iconRow).toHaveCount(0, T)
  await orcaPage.screenshot({ path: '/tmp/forca-answer-chat.png' })

  // On the task page: no options, a written answer, no chat to tell.
  const shipRow = orcaPage.locator(`[data-forca-sidebar-decision="${ship}"]`)
  await shipRow.getByText('Ship on Friday?').click()
  const pageBox = orcaPage.locator('[data-forca-decision-answer]')
  await expect(pageBox.getByText('Your answer')).toBeVisible(T)
  await pageBox.getByRole('textbox').fill('Yes, after the build passes.')
  await orcaPage.screenshot({ path: '/tmp/forca-answer-task-page.png' })
  await pageBox.getByRole('textbox').press('Meta+Enter')
  await expect(orcaPage.getByText('Answered. The answer is saved on the task.')).toBeVisible(T)
  await expect.poll(() => status(ship), T).toBe('Done')
  expect(await comments(ship)).toContain('Answer: Yes, after the build passes.')
  await expect(pageBox).toHaveCount(0, T)
})
