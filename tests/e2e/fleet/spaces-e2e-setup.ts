import { execFile } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type Page } from '@stablyai/playwright-test'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { attachGitRepo } from '../golden-journeys/multi-window/multi-window-golden-steps'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only: helpers for the spaces e2e specs.

const run = promisify(execFile)

type ChatFilter = { space: string; kind: 'needs-you' | 'working' | 'done' }

type SpacesHook = {
  store: {
    getState: () => {
      setOn: (on: boolean) => void
      current: string | null
      chatFilter: ChatFilter | null
      chatSort: 'attention' | 'activity' | 'started' | 'workspace'
    }
    setState: (state: {
      docked?: string[] | null
      chatFilter?: ChatFilter | null
      linksIn?: 'space' | 'window'
      sidebarOnlyTabs?: boolean
    }) => void
  }
  sleepNow: (now: number) => Promise<string[]>
  swipe: (update: { kind: 'commit'; direction: 'back' | 'forward' }) => void
}

declare global {
  // oxlint-disable-next-line typescript-eslint/consistent-type-definitions -- declaration merging requires interface
  interface Window {
    __forcaSpaces?: SpacesHook
  }
}

/** Links from other apps go to the link window instead of a tab in the current space (the
 *  default). Waits until main has heard it, so the next link takes the new route. */
export async function sendOutsideLinksToLinkWindow(page: Page): Promise<void> {
  await page.evaluate(async () => {
    window.__forcaSpaces?.store.setState({ linksIn: 'window' })
    await window.api.fleet?.spaces?.setLinkHandler('window')
  })
}

export async function makeSecondProject(page: Page, name: string): Promise<string> {
  const repoPath = path.join(mkdtempSync(path.join(tmpdir(), 'forca-space-')), name)
  mkdirSync(repoPath)
  writeFileSync(path.join(repoPath, 'README.md'), `# ${name}\n`)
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

export function shownSpace(page: Page): Promise<string | null> {
  return page.locator('[data-forca-space-sidebar]').getAttribute('data-forca-space-sidebar')
}

export function activeRepo(page: Page): Promise<string> {
  return page.evaluate(() => {
    const state = window.__store?.getState()
    const active = state?.activeWorktreeId
    for (const [repoId, worktrees] of Object.entries(state?.worktreesByRepo ?? {})) {
      if (worktrees.some((worktree) => worktree.id === active)) {
        return repoId
      }
    }
    return ''
  })
}

/** Marks the active terminal as an agent in `state`, the way agent hooks report it. */
export async function reportAgent(
  page: Page,
  state: 'working' | 'waiting' | 'done',
  prompt: string,
  tool?: { toolName: string; toolInput: string }
): Promise<void> {
  const { paneKey, worktreeId } = await waitForActivePaneHookDescriptor(page)
  await page.evaluate(
    ({ paneKey, worktreeId, state, prompt, tool }) => {
      window.__store
        ?.getState()
        .setAgentStatus(
          paneKey,
          { state, agentType: 'claude', prompt, ...tool },
          prompt,
          undefined,
          { worktreeId }
        )
    },
    { paneKey, worktreeId, state, prompt, tool }
  )
}

/** The corner around the dock, where its peek and "All" open. */
export async function bottomLeft(
  page: Page
): Promise<{ x: number; y: number; width: number; height: number }> {
  const dock = await page.locator('[data-forca-space-dock]').boundingBox()
  const bottom = dock ? dock.y + dock.height : 800
  const height = Math.min(520, bottom)
  return { x: 0, y: bottom - height, width: 560, height }
}

/** `sidebarOnlyTabs`: panes show the quiet head instead of a tab strip (no-tab-strip.md). Off by
 *  default here, so specs written for the strip keep it. */
export async function turnSpacesOn(
  page: Page,
  options: { sidebarOnlyTabs?: boolean } = {}
): Promise<void> {
  await page.evaluate((on) => {
    window.__forcaSpaces?.store.setState({ sidebarOnlyTabs: on })
  }, options.sidebarOnlyTabs === true)
  // Upstream's setup-script card sits over the bottom of the sidebar, where the dock is.
  await dismissSetupScriptPrompts(page)
  // Toasts sit over the bottom of the left sidebar since 4d89e987b, so the Claude theme offer
  // (shown once a Claude agent runs, open until answered) would cover the dock. Answer it first so
  // it never comes back, then close one that is already open.
  await page.evaluate(async () => {
    await window.__store?.getState().updateSettings({ claudeCodeThemeSyncOffer: 'settled' })
  })
  await closeToasts(page)
  await page
    .getByRole('button', { name: /^Workspace options/ })
    .first()
    .click()
  await page.locator('[data-forca-spaces-toggle]').click()
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-forca-space-sidebar]')).toBeVisible()
}

/** Closes upstream's toasts (such as the Claude theme offer), which sit over the bottom left. */
export async function closeToasts(page: Page): Promise<void> {
  const toasts = page.locator('[data-sonner-toast]')
  await expect(async () => {
    const close = toasts.getByRole('button', { name: 'Close toast' })
    if ((await close.count()) > 0) {
      await close.first().click()
    }
    await expect(toasts).toHaveCount(0, { timeout: 1_000 })
  }).toPass()
}

/** Goes to a space from the All sheet, the way the sidebar's old tree did. */
export async function openFromSheet(page: Page, id: string): Promise<void> {
  await page.locator('[data-forca-space-all-button]').click()
  await page
    .locator(`[data-forca-space-sheet-section^="g:"] [data-forca-space-sheet-card="${id}"]`)
    .click()
  await expect(page.locator('[data-forca-space-sheet]')).toHaveCount(0)
  await expect.poll(() => shownSpace(page)).toBe(id)
}

/** The ids of the workspace rows the sidebar lists. */
export function listedWorkspaces(page: Page): Promise<string[]> {
  return page
    .locator('[data-forca-space-sidebar] [data-forca-space-workspace]')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-forca-space-workspace') ?? ''))
}
