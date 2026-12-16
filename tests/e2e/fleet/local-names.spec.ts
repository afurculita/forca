import { spawn, type ChildProcess } from 'node:child_process'
import { hostname } from 'node:os'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only: `*.localhost` and `*.local` pages count as local. A `.localhost` name and this
// Mac's own `.local` name get the dev badge; a `.local` name that is not this Mac never does.

const PORT = 51_875

function worktree(page: Page): Promise<{ id: string; path: string }> {
  return page.evaluate(() => {
    const state = window.__store?.getState()
    const id = state?.activeWorktreeId ?? ''
    const path =
      Object.values(state?.worktreesByRepo ?? {})
        .flat()
        .find((entry) => entry.id === id)?.path ?? ''
    return { id, path }
  })
}

async function serverAnswers(): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${PORT}/`)).ok
  } catch {
    return false
  }
}

function openPage(page: Page, worktreeId: string, url: string): Promise<unknown> {
  return page.evaluate(
    ({ worktreeId, url }) =>
      window.__store
        ?.getState()
        .createBrowserTab(worktreeId, url, { browserRuntimeEnvironmentId: null })?.id,
    { worktreeId, url }
  )
}

test('local names: .localhost and this Mac’s .local get the badge, others do not', async ({
  orcaPage
}) => {
  // Why: each page waits for a port scan, and the stranger .local name waits out its lookup.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  const { id, path } = await worktree(orcaPage)
  expect(path).not.toBe('')
  // Bound to every interface, so this Mac's LAN name reaches it too.
  const server: ChildProcess = spawn(
    'python3',
    ['-m', 'http.server', String(PORT), '--bind', '0.0.0.0'],
    { cwd: path, stdio: 'ignore' }
  )
  try {
    // Why: the tab's first port scan must already see the server, or the badge waits for the
    // next background scan 30 seconds later.
    await expect.poll(serverAnswers, { timeout: 20_000 }).toBe(true)
    const badge = orcaPage.locator('[data-forca-dev-badge]:visible')

    await openPage(orcaPage, id, `http://dev.app.localhost:${PORT}/`)
    await expect(badge).toHaveText(`:${PORT} · python http`, { timeout: 45_000 })

    const ownName = hostname()
    if (ownName.toLowerCase().endsWith('.local')) {
      await openPage(orcaPage, id, `http://${ownName}:${PORT}/`)
      await expect(orcaPage.locator('input[aria-label="Search or enter URL"]:visible')).toHaveValue(
        new RegExp(ownName, 'i')
      )
      await expect(badge).toHaveText(`:${PORT} · python http`, { timeout: 45_000 })
    }

    // A .local name that does not resolve here is someone else's machine: no badge.
    await openPage(orcaPage, id, `http://nobody-here-forca.local:${PORT}/`)
    await expect(orcaPage.locator('input[aria-label="Search or enter URL"]:visible')).toHaveValue(
      /nobody-here-forca/
    )
    // The badge asked main the same question when the page opened, so once this answer is in,
    // the badge has its answer too.
    const isThisMac = await orcaPage.evaluate(
      async (host) => (await window.api.fleet?.devServer.hostIsThisMac(host)) ?? null,
      'nobody-here-forca.local'
    )
    expect(isThisMac).toBe(false)
    await expect(badge).toHaveCount(0)
  } finally {
    server.kill()
  }
})
