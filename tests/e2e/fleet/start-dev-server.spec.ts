import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-261): a workspace with no server running shows "Start dev server" on
// its New Tab page, guessed from package.json. It starts in a background terminal, and the tab
// opens the page once the server answers.

const PORT = 51_880

function activeWorktree(page: Page): Promise<{ id: string; path: string }> {
  return page.evaluate(() => {
    const state = window.__store?.getState()
    const id = state?.activeWorktreeId ?? ''
    return { id, path: state?.getKnownWorktreeById(id)?.path ?? '' }
  })
}

async function serverAnswers(): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${PORT}/`)).ok
  } catch {
    return false
  }
}

function killListeners(): void {
  try {
    const pids = execFileSync('lsof', ['-t', `-iTCP:${PORT}`, '-sTCP:LISTEN'], {
      encoding: 'utf8'
    })
    execFileSync('kill', pids.trim().split('\n'))
  } catch {
    // Nothing listens there.
  }
}

function terminalCount(page: Page, worktreeId: string): Promise<number> {
  return page.evaluate(
    (id) => window.__store?.getState().tabsByWorktree[id]?.length ?? 0,
    worktreeId
  )
}

test('start dev server: runs the package.json dev script and opens its page', async ({
  orcaPage
}) => {
  // Why: a real server starts through npm, and the page waits for port scans before it opens.
  test.setTimeout(120_000)
  killListeners()
  await waitForSessionReady(orcaPage)
  const worktree = await activeWorktree(orcaPage)
  expect(worktree.path).not.toBe('')
  const packageFile = join(worktree.path, 'package.json')
  const original = readFileSync(packageFile, 'utf8')
  writeFileSync(
    packageFile,
    JSON.stringify({
      name: 'start-dev-server-e2e',
      scripts: { dev: `python3 -m http.server ${PORT} --bind 127.0.0.1` }
    })
  )
  try {
    const browserTabId = await orcaPage.evaluate(
      (id) =>
        window.__store?.getState().createBrowserTab(id, 'about:blank', { activate: true })?.id ??
        '',
      worktree.id
    )
    const row = orcaPage.locator('[data-forca-start-dev-server]:visible')
    await expect(row).toBeVisible({ timeout: 30_000 })
    const terminalsBefore = await terminalCount(orcaPage, worktree.id)
    await expect(row).toContainText('Start dev server')
    await expect(row).toContainText('npm run dev · from package.json')
    await row.getByRole('button').first().click()

    await expect.poll(serverAnswers, { timeout: 30_000 }).toBe(true)
    // The server runs in a new terminal tab that did not take the page off screen.
    expect(await terminalCount(orcaPage, worktree.id)).toBe(terminalsBefore + 1)
    // Once the scan sees the port, the New Tab page opens the server's page in the same tab.
    await expect
      .poll(
        () =>
          orcaPage.evaluate(
            ({ id, tabId }) =>
              window.__store?.getState().browserTabsByWorktree[id]?.find((tab) => tab.id === tabId)
                ?.url ?? '',
            { id: worktree.id, tabId: browserTabId }
          ),
        { timeout: 45_000 }
      )
      .toContain(`:${PORT}`)
  } finally {
    writeFileSync(packageFile, original)
    killListeners()
  }
})
