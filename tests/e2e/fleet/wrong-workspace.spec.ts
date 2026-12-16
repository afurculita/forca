import { spawn, type ChildProcess } from 'node:child_process'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-257): a local page served by another workspace's process gets a thin
// warning bar under the address bar, with a way to go to that workspace or dismiss the warning.

const PORT = 51_876

type Worktree = { id: string; path: string }

function twoWorktrees(page: Page): Promise<{ here: Worktree; other: Worktree | null }> {
  return page.evaluate(() => {
    const state = window.__store?.getState()
    const all = Object.values(state?.worktreesByRepo ?? {}).flat()
    const hereId = state?.activeWorktreeId ?? ''
    const here = all.find((entry) => entry.id === hereId)
    const other = all.find((entry) => entry.id !== hereId)
    return {
      here: { id: hereId, path: here?.path ?? '' },
      other: other ? { id: other.id, path: other.path } : null
    }
  })
}

async function serverAnswers(): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${PORT}/`)).ok
  } catch {
    return false
  }
}

function openPage(page: Page, worktreeId: string): Promise<unknown> {
  return page.evaluate(
    ({ worktreeId, url }) =>
      window.__store
        ?.getState()
        .createBrowserTab(worktreeId, url, { browserRuntimeEnvironmentId: null })?.id,
    { worktreeId, url: `http://127.0.0.1:${PORT}/` }
  )
}

function activeWorktreeId(page: Page): Promise<string> {
  return page.evaluate(() => window.__store?.getState().activeWorktreeId ?? '')
}

test('wrong workspace: warns when another workspace serves the page', async ({ orcaPage }) => {
  // Why: each page waits for a port scan, and the test opens pages in two workspaces.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  const { here, other } = await twoWorktrees(orcaPage)
  expect(other).not.toBeNull()
  if (!other) {
    return
  }
  // The server runs in the other workspace's folder, so the port scan gives it that owner.
  const server: ChildProcess = spawn('python3', ['-m', 'http.server', String(PORT)], {
    cwd: other.path,
    stdio: 'ignore'
  })
  try {
    // Why: the tab's first port scan must already see the server, or the bar waits for the
    // next background scan 30 seconds later.
    await expect.poll(serverAnswers, { timeout: 20_000 }).toBe(true)
    const bar = orcaPage.locator('[data-forca-wrong-workspace]:visible')

    await openPage(orcaPage, here.id)
    await expect(bar).toContainText('not by this workspace', { timeout: 45_000 })

    // "Switch to it" goes to the workspace that runs the server.
    await bar.getByRole('button', { name: 'Switch to it' }).click()
    await expect.poll(() => activeWorktreeId(orcaPage)).toBe(other.id)

    // In its own workspace the same page gets no warning.
    await openPage(orcaPage, other.id)
    await expect(orcaPage.locator('[data-forca-dev-badge]:visible')).toBeVisible({
      timeout: 45_000
    })
    await expect(bar).toHaveCount(0)

    // Back in the first workspace the warning is still there until dismissed.
    await orcaPage.evaluate((id) => window.__store?.getState().setActiveWorktree(id), here.id)
    await expect(bar).toBeVisible({ timeout: 20_000 })
    await bar.getByRole('button', { name: 'Dismiss' }).click()
    await expect(bar).toHaveCount(0)
  } finally {
    server.kill()
  }
})
