import { execFileSync } from 'node:child_process'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { ensureTerminalVisible, waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-255): a page served from this Mac shows `:port · kind` in the address
// bar. Its menu opens the terminal that runs the server, restarts it there, and stops it.

const PORT = 51_873

function activeWorktree(page: Page): Promise<string> {
  return page.evaluate(() => window.__store?.getState().activeWorktreeId ?? '')
}

async function startServerInTerminal(page: Page): Promise<void> {
  await ensureTerminalVisible(page)
  const terminal = page.locator('.xterm').first()
  await expect(terminal).toBeVisible()
  await terminal.click()
  await page.keyboard.type(`python3 -m http.server ${PORT} --bind 127.0.0.1`)
  await page.keyboard.press('Enter')
}

async function serverAnswers(): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${PORT}/`)).ok
  } catch {
    return false
  }
}

/** The process listening on the test port, or '' when none is. */
function listenerPid(): string {
  try {
    return execFileSync('lsof', ['-t', `-iTCP:${PORT}`, '-sTCP:LISTEN'], {
      encoding: 'utf8'
    }).trim()
  } catch {
    return ''
  }
}

test('dev badge: shows the local server, restarts and stops it', async ({ orcaPage }) => {
  // Why: it starts a real server, restarts it in its terminal and waits for port scans each time.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  const main = await activeWorktree(orcaPage)
  await startServerInTerminal(orcaPage)
  await expect.poll(serverAnswers, { timeout: 20_000 }).toBe(true)

  await orcaPage.evaluate(
    ({ main, url }) =>
      window.__store?.getState().createBrowserTab(main, url, { browserRuntimeEnvironmentId: null }),
    { main, url: `http://127.0.0.1:${PORT}/` }
  )

  const badge = orcaPage.locator('[data-forca-dev-badge]')
  await expect(badge).toBeVisible({ timeout: 45_000 })
  await expect(badge).toHaveText(`:${PORT} · python http`)

  await badge.click()
  const menu = orcaPage.getByRole('menu')
  await expect(menu).toContainText('Runs in')
  await expect(menu).toContainText(/up \d+s/)
  await expect(menu.getByRole('menuitem', { name: 'Open its terminal' })).toBeEnabled()

  // Restart: Ctrl+C in its terminal, then the same command again. The server comes back.
  // The gap is shorter than a poll, so check the listener is a new process instead.
  const before = listenerPid()
  expect(before).not.toBe('')
  await menu.getByRole('menuitem', { name: 'Restart' }).click()
  await expect.poll(listenerPid, { timeout: 20_000 }).not.toMatch(new RegExp(`^(${before})?$`))
  await expect.poll(serverAnswers, { timeout: 10_000 }).toBe(true)
  await expect(badge).toBeVisible({ timeout: 20_000 })

  // Stop: the server ends and the badge goes away.
  await badge.click()
  await orcaPage.getByRole('menu').getByRole('menuitem', { name: 'Stop server' }).click()
  // A refused stop shows its reason in a toast; reading all toasts makes a failure name it.
  await expect(orcaPage.locator('[data-sonner-toaster]')).toContainText(
    `Stopped the server on :${PORT}`,
    { timeout: 15_000 }
  )
  await expect.poll(serverAnswers, { timeout: 15_000 }).toBe(false)
  await expect(badge).toBeHidden({ timeout: 20_000 })
})
