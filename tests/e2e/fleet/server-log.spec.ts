import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { ensureTerminalVisible, waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-264): the dev badge's menu docks the output of the server's terminal
// under the page. Picking a failed request marks the log lines printed at that moment.

const PORT = 51_877
const PAGE = `<!doctype html><title>Log test</title><p>hello</p><script>
  setTimeout(() => fetch('/missing-264.txt'), 1500)
</script>`

async function startServerInTerminal(page: Page, folder: string): Promise<void> {
  await ensureTerminalVisible(page)
  const terminal = page.locator('.xterm').first()
  await expect(terminal).toBeVisible()
  await terminal.click()
  await page.keyboard.type(`python3 -m http.server ${PORT} --bind 127.0.0.1 --directory ${folder}`)
  await page.keyboard.press('Enter')
}

async function serverAnswers(): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${PORT}/`)).ok
  } catch {
    return false
  }
}

function stopServer(): void {
  try {
    const pids = execFileSync('lsof', ['-t', `-iTCP:${PORT}`, '-sTCP:LISTEN'], { encoding: 'utf8' })
    for (const pid of pids.trim().split('\n').filter(Boolean)) {
      process.kill(Number(pid))
    }
  } catch {
    // Nothing listens any more.
  }
}

test('server log: docks the server output and jumps to a failed request', async ({ orcaPage }) => {
  // Why: it starts a real server in a terminal, waits for a port scan, then loads the page twice.
  test.setTimeout(120_000)
  const folder = mkdtempSync(join(tmpdir(), 'forca-server-log-'))
  writeFileSync(join(folder, 'index.html'), PAGE)
  try {
    await waitForSessionReady(orcaPage)
    await startServerInTerminal(orcaPage, folder)
    await expect.poll(serverAnswers, { timeout: 20_000 }).toBe(true)
    await orcaPage.evaluate((url) => {
      const state = window.__store?.getState()
      state?.createBrowserTab(state.activeWorktreeId ?? '', url, {
        browserRuntimeEnvironmentId: null
      })
    }, `http://127.0.0.1:${PORT}/`)

    const badge = orcaPage.locator('[data-forca-dev-badge]:visible')
    await expect(badge).toBeVisible({ timeout: 45_000 })
    await badge.click()
    await orcaPage.getByRole('menuitem', { name: 'Show server log' }).click()

    const log = orcaPage.locator('[data-forca-server-log]:visible')
    await expect(log).toHaveAttribute('data-forca-server-log', 'open')
    await expect(log).toContainText(`:${PORT} · python http`)
    await expect(log.locator('[data-forca-server-log-lines]')).toContainText(
      '"GET / HTTP/1.1" 200',
      {
        timeout: 15_000
      }
    )

    // Load the page again with the log open: its failed request now has log lines with a time.
    const address = orcaPage.locator('input[aria-label="Search or enter URL"]:visible').first()
    await address.click()
    await address.fill(`http://127.0.0.1:${PORT}/?again`)
    await address.press('Enter')
    const failed = log.locator('[data-forca-server-log-requests]')
    await expect(failed).toBeVisible({ timeout: 30_000 })
    await expect(log.locator('[data-forca-server-log-lines]')).toContainText('missing-264.txt', {
      timeout: 15_000
    })
    // A late reload of the page empties the list for a moment, which closes the menu: retry.
    await expect(async () => {
      await failed.click()
      await orcaPage.getByRole('menuitem', { name: /missing-264\.txt/ }).click({ timeout: 3_000 })
    }).toPass({ timeout: 20_000 })
    await expect(
      log.locator('[data-marked]').filter({ hasText: 'missing-264.txt' }).first()
    ).toBeVisible()

    // Fold to the header, then close; the badge menu offers it again.
    await orcaPage.screenshot({ path: '/tmp/server-log.png' })
    await log.getByRole('button', { name: 'Fold the log' }).click()
    await expect(log).toHaveAttribute('data-forca-server-log', 'folded')
    await expect(log.locator('[data-forca-server-log-lines]')).toHaveCount(0)
    await log.getByRole('button', { name: 'Close the server log' }).click()
    await expect(orcaPage.locator('[data-forca-server-log]:visible')).toHaveCount(0)
    await badge.click()
    await expect(orcaPage.getByRole('menuitem', { name: 'Show server log' })).toBeVisible()
  } finally {
    stopServer()
  }
})
