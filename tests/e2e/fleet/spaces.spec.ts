import { execFile } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { attachGitRepo } from '../golden-journeys/multi-window/multi-window-golden-steps'
import { dismissSetupScriptPrompts } from '../workspaces/sidebar/sidebar-setup-prompt'

// Forca fork only (fleet/plans/spaces-rooms.md, step 5): spaces mode shows one project at a time,
// and the dock and ⌘ number switch spaces.

const run = promisify(execFile)

type SpacesHook = {
  store: { getState: () => { setOn: (on: boolean) => void; current: string | null } }
}

declare global {
  // oxlint-disable-next-line typescript-eslint/consistent-type-definitions -- declaration merging requires interface
  interface Window {
    __forcaSpaces?: SpacesHook
  }
}

async function makeSecondProject(page: Page, name: string): Promise<string> {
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

function shownSpace(page: Page): Promise<string | null> {
  return page.locator('[data-forca-space-sidebar]').getAttribute('data-forca-space-sidebar')
}

function activeRepo(page: Page): Promise<string> {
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
async function reportAgent(
  page: Page,
  state: 'working' | 'waiting',
  prompt: string
): Promise<void> {
  const { paneKey, worktreeId } = await waitForActivePaneHookDescriptor(page)
  await page.evaluate(
    ({ paneKey, worktreeId, state, prompt }) => {
      window.__store
        ?.getState()
        .setAgentStatus(paneKey, { state, agentType: 'claude', prompt }, prompt, undefined, {
          worktreeId
        })
    },
    { paneKey, worktreeId, state, prompt }
  )
}

/** The corner around the dock, where its peek and "All" open. */
async function bottomLeft(
  page: Page
): Promise<{ x: number; y: number; width: number; height: number }> {
  const dock = await page.locator('[data-forca-space-dock]').boundingBox()
  const bottom = dock ? dock.y + dock.height : 800
  const height = Math.min(520, bottom)
  return { x: 0, y: bottom - height, width: 560, height }
}

async function turnSpacesOn(page: Page): Promise<void> {
  // Upstream's setup-script card sits over the bottom of the sidebar, where the dock is.
  await dismissSetupScriptPrompts(page)
  await page
    .getByRole('button', { name: /^Workspace options/ })
    .first()
    .click()
  await page.locator('[data-forca-spaces-toggle]').click()
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-forca-space-sidebar]')).toBeVisible()
}

test('spaces: one project at a time, switched from the dock and ⌘ number', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const first = await activeRepo(orcaPage)
  await reportAgent(orcaPage, 'working', 'Fix checkout tax rounding')
  const second = await makeSecondProject(orcaPage, 'billing')

  // Each project's colour (Repo.badgeColor) tints its space.
  await orcaPage.evaluate(
    async ({ first, second }) => {
      const state = window.__store?.getState()
      await state?.updateRepo(first, { badgeColor: '#e8833a' })
      await state?.updateRepo(second, { badgeColor: '#5b9cf2' })
    },
    { first, second }
  )
  await turnSpacesOn(orcaPage)
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)
  const squares = orcaPage.locator('[data-forca-space-dock-square]')
  await expect(squares).toHaveCount(2)

  // A dock click shows the other project and opens its workspace.
  await orcaPage.locator(`[data-forca-space-dock-square="${second}"]`).click()
  await expect.poll(() => shownSpace(orcaPage)).toBe(second)
  await expect.poll(() => activeRepo(orcaPage)).toBe(second)
  await reportAgent(orcaPage, 'waiting', 'Approve the invoice migration')

  // ⌘1 follows the dock order: back to the first project. Main sends this message for ⌘1 (the key
  // itself does not reach main's shortcut routing in a hidden test window).
  await electronApp.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]?.webContents.send('ui:jumpToWorktreeIndex', 0)
  })
  await expect.poll(() => shownSpace(orcaPage)).toBe(first)
  await expect.poll(() => activeRepo(orcaPage)).toBe(first)

  // The other space's waiting chat: an orange count on its square and a row under Needs you.
  await expect(
    orcaPage.locator(`[data-forca-space-dock-square="${second}"] [data-forca-space-waiting="1"]`)
  ).toBeVisible()
  await expect(orcaPage.locator('[data-forca-space-needs-you]')).toContainText(
    'Approve the invoice migration'
  )
  await expect(orcaPage.locator('[data-forca-space-sidebar]')).toContainText(
    'Fix checkout tax rounding'
  )
  await orcaPage.locator('[data-sidebar-content-shell]').screenshot({
    path: '/tmp/forca-step5-sidebar.png'
  })

  // Hovering a square peeks at that space without switching (a click on it closes the peek until
  // the pointer leaves, so start from elsewhere).
  await orcaPage.mouse.move(600, 300)
  await orcaPage.locator(`[data-forca-space-dock-square="${second}"]`).hover()
  await expect(orcaPage.locator(`[data-forca-space-peek="${second}"]`)).toBeVisible()
  expect(await shownSpace(orcaPage)).toBe(first)
  await orcaPage.screenshot({
    path: '/tmp/forca-step5-peek.png',
    clip: await bottomLeft(orcaPage)
  })
  await orcaPage.mouse.move(600, 300)

  // "All" shows every space.
  await expect(orcaPage.locator('[data-forca-space-peek]')).toHaveCount(0)
  await orcaPage.locator('[data-forca-space-all-button]').click()
  await expect(orcaPage.locator('[data-forca-space-card]')).toHaveCount(2)
  await orcaPage
    .locator('[data-forca-space-all]')
    .evaluate((element) =>
      Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished))
    )
  await orcaPage.screenshot({
    path: '/tmp/forca-step5-all.png',
    clip: await bottomLeft(orcaPage)
  })
  await orcaPage.keyboard.press('Escape')
})
