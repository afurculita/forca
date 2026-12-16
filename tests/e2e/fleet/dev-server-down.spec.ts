import { execFileSync } from 'node:child_process'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { ensureTerminalVisible, waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-256): when a local server stops, its page says what last ran there and
// where. Start it runs that again in its old terminal when the shell is idle, or in a new
// terminal when the old one is busy; the page reloads by itself once the server answers.

const PORT = 51_874
const URL = `http://127.0.0.1:${PORT}/`
const COMMAND = `python3 -m http.server ${PORT} --bind 127.0.0.1`

function activeWorktree(page: Page): Promise<string> {
  return page.evaluate(() => window.__store?.getState().activeWorktreeId ?? '')
}

/** Starts the server in the active terminal and returns that terminal's pty id. */
async function startServerInTerminal(page: Page): Promise<string> {
  await ensureTerminalVisible(page)
  const terminal = page.locator('.xterm').first()
  await expect(terminal).toBeVisible()
  await terminal.click()
  await page.keyboard.type(COMMAND)
  await page.keyboard.press('Enter')
  return page.evaluate(() => {
    const state = window.__store?.getState()
    return state?.activeTabId ? (state.ptyIdsByTabId[state.activeTabId]?.[0] ?? '') : ''
  })
}

async function serverAnswers(): Promise<boolean> {
  try {
    return (await fetch(URL)).ok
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
    { worktreeId, url: URL }
  )
}

async function stopFromBadge(page: Page): Promise<void> {
  // Earlier page tabs stay mounted out of sight; act on the one on screen.
  const badge = page.locator('[data-forca-dev-badge]:visible').first()
  await expect(badge).toBeVisible({ timeout: 45_000 })
  await badge.click()
  await page.getByRole('menu').getByRole('menuitem', { name: 'Stop server' }).click()
  await expect.poll(serverAnswers, { timeout: 15_000 }).toBe(false)
}

test('down page: says what last ran and starts it again', async ({ orcaPage }) => {
  // Why: a real server starts three times, and each start waits for port scans and a page reload.
  test.setTimeout(180_000)
  await waitForSessionReady(orcaPage)
  const main = await activeWorktree(orcaPage)
  const serverPty = await startServerInTerminal(orcaPage)
  expect(serverPty).not.toBe('')
  await expect.poll(serverAnswers, { timeout: 20_000 }).toBe(true)

  // The badge sees the server and remembers what started it.
  await openPage(orcaPage, main)
  await expect
    .poll(() => orcaPage.evaluate(() => window.localStorage.getItem('forca.devServers.v1') ?? ''), {
      timeout: 45_000
    })
    .toContain(`"port":${PORT}`)
  await stopFromBadge(orcaPage)

  // Opening the page now fails; the card says what ran there.
  await openPage(orcaPage, main)
  const card = orcaPage.locator('[data-forca-dev-server-down]:visible')
  await expect(card).toBeVisible({ timeout: 30_000 })
  await expect(card).toContainText(`Last started by ${COMMAND}`)

  // Its terminal is idle, so Start runs the command there and the page loads by itself.
  await card.getByRole('button', { name: 'Start it' }).click()
  await expect(card).toContainText('Started in its terminal')
  await expect.poll(serverAnswers, { timeout: 20_000 }).toBe(true)
  await expect(card).toBeHidden({ timeout: 45_000 })

  // Its terminal is busy now, so Start opens a new terminal for the server.
  await stopFromBadge(orcaPage)
  await orcaPage.evaluate(
    (ptyId) => window.api.pty.write(ptyId, 'sleep 300\r', 'driving'),
    serverPty
  )
  await openPage(orcaPage, main)
  await expect(card).toBeVisible({ timeout: 30_000 })
  const tabsBefore = await orcaPage.evaluate(
    (worktreeId) => window.__store?.getState().tabsByWorktree[worktreeId]?.length ?? 0,
    main
  )
  await card.getByRole('button', { name: 'Start it' }).click()
  await expect(card).toContainText('Started in a new terminal')
  await expect.poll(serverAnswers, { timeout: 30_000 }).toBe(true)
  await expect(card).toBeHidden({ timeout: 45_000 })
  expect(
    await orcaPage.evaluate(
      (worktreeId) => window.__store?.getState().tabsByWorktree[worktreeId]?.length ?? 0,
      main
    )
  ).toBe(tabsBefore + 1)

  // Leave no server behind for the next test.
  const pid = execFileSync('lsof', ['-t', `-iTCP:${PORT}`, '-sTCP:LISTEN'], { encoding: 'utf8' })
  execFileSync('kill', pid.trim().split('\n'))
})
