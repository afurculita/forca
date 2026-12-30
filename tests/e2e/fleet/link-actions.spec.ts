import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect, type Locator, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  getActiveWorktreeId,
  switchToWorktree,
  waitForActiveWorktree,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { makeSecondProject } from './spaces-e2e-setup'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (fleet/plans/link-routing.md, step 5): a review comment, a failed CI run and an
// error link land where they belong, and the chip offers to hand them to an agent. A fake
// `claude` plays the agent; no model is called. GitHub is never asked: main reads FORCA_CI_RUN.

const T = { timeout: 30_000 }

const stubRoot = mkdtempSync(path.join(os.tmpdir(), 'forca-link-actions-'))
const wrapperPath = path.join(stubRoot, 'claude')
writeFileSync(
  wrapperPath,
  `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} ${JSON.stringify(
    path.join(process.cwd(), 'tests', 'e2e', 'fleet', 'claude-prompts-stub.cjs')
  )} ${JSON.stringify(path.join(stubRoot, 'claude-stub.jsonl'))} "$@"\n`
)
chmodSync(wrapperPath, 0o755)

test.use({ orcaAppExtraEnv: { PATH: `${stubRoot}${path.delimiter}${process.env.PATH ?? ''}` } })

/** The newest landing chip that is not on its way out. */
function shownChip(page: Page): Locator {
  return page
    .locator(
      '[data-sonner-toast]:not([data-removed="true"]) [data-testid="fleet-link-landing-chip"]'
    )
    .first()
}

test('review comments, failed runs and error links offer to hand the link to an agent', async ({
  electronApp,
  orcaPage
}) => {
  // Why: it starts two room chats with the fake agent.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)
  await dismissSetupScriptPrompts(orcaPage)
  const home = await waitForActiveWorktree(orcaPage)
  await orcaPage.evaluate(async (claude) => {
    await window.__store!.getState().updateSettings({
      nativeChatProviders: { claude: true, codex: true },
      defaultTuiAgent: 'claude',
      claudeCodeThemeSyncOffer: 'settled',
      agentCmdOverrides: { claude }
    })
  }, wrapperPath)
  const repoId = await makeSecondProject(orcaPage, 'routed')
  const otherOf = (id: string) =>
    orcaPage.evaluate((repo) => {
      const worktree = window.__store?.getState().worktreesByRepo[repo]?.[0]
      return worktree ? { id: worktree.id, branch: worktree.branch } : null
    }, id)
  await expect.poll(() => otherOf(repoId)).not.toBeNull()
  const other = (await otherOf(repoId)) ?? { id: '', branch: '' }
  // The second project's remote is github.com/forca-e2e/routed, and its workspace has PR #42.
  await orcaPage.evaluate(
    async ({ id, worktreeId }) => {
      const store = window.__store!
      store.setState({
        repos: store.getState().repos.map((repo) =>
          repo.id === id
            ? {
                ...repo,
                gitRemoteIdentity: {
                  canonicalKey: 'github.com/forca-e2e/routed',
                  remoteName: 'origin',
                  remoteUrl: 'https://github.com/forca-e2e/routed.git'
                }
              }
            : repo
        )
      })
      await store.getState().updateWorktreeMeta(worktreeId, { linkedPR: 42 })
    },
    { id: repoId, worktreeId: other.id }
  )
  const sendLink = (link: string) =>
    electronApp.evaluate(({ app }, target) => {
      app.emit('open-url', { preventDefault: () => undefined }, target)
    }, link)
  const ciRun = (run: object) =>
    electronApp.evaluate((_electron, json) => {
      process.env.FORCA_CI_RUN = json
    }, JSON.stringify(run))
  const goHome = async () => {
    await switchToWorktree(orcaPage, home)
    await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(home)
  }
  const chip = shownChip(orcaPage)
  const chatText = () =>
    orcaPage
      .locator('[data-native-chat-root="true"]')
      .last()
      .innerText()
      .catch(() => '')

  // 1. A failed run lands in the workspace of its branch and offers the fix.
  await goHome()
  await ciRun({
    head_branch: other.branch.replace(/^refs\/heads\//, ''),
    conclusion: 'failure',
    pull_requests: []
  })
  await sendLink('https://github.com/forca-e2e/routed/actions/runs/123/job/456')
  await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other.id)
  await expect(chip).toContainText('This workspace is on')
  await expect(chip.getByRole('button', { name: 'Fix the failing check' })).toBeVisible()

  // 2. A run that passed asks for nothing.
  await goHome()
  await ciRun({ head_branch: 'main', conclusion: 'success', pull_requests: [{ number: 42 }] })
  await sendLink('https://github.com/forca-e2e/routed/actions/runs/124')
  await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other.id)
  await expect(chip).toContainText('This workspace has PR #42')
  await expect(chip.getByRole('button', { name: 'Fix the failing check' })).toHaveCount(0)

  // 3. A review comment lands with its pull request; the button starts the room's agent with it.
  await goHome()
  await sendLink('https://github.com/forca-e2e/routed/pull/42#discussion_r1001')
  await expect.poll(() => getActiveWorktreeId(orcaPage)).toBe(other.id)
  await expect(chip).toContainText('This workspace has PR #42')
  await chip.getByRole('button', { name: 'Ask the agent to fix this' }).click()
  await expect(orcaPage.locator('[data-tab-chat-room-window="agent"]')).toBeVisible(T)
  // Why: the chat first shows a one-line preview of the prompt, cut before the link.
  await expect
    .poll(chatText, T)
    .toContain(
      'A reviewer left a comment on pull request #42: https://github.com/forca-e2e/routed/pull/42#discussion_r1001'
    )

  // 4. An error link no rule knows opens here and offers a new chat.
  await goHome()
  await sendLink('https://acme.sentry.io/issues/4567/?project=12')
  await expect(chip).toContainText('Opened here')
  await chip.getByRole('button', { name: 'Investigate in a new chat' }).click()
  await expect.poll(chatText, T).toContain('Investigate this Sentry error')
  expect(await getActiveWorktreeId(orcaPage)).toBe(home)
})
