import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { openTab } from './tab-network-pages'

// Forca fork only (LOCAL-280): "Lighthouse…" on the dev badge runs real Lighthouse in a separate
// headless Chrome, shows the four scores, and on the next run the change from the one before.
// Stop ends the run, and no headless Chrome is left running afterwards.

const PORT = 51_883
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const run = promisify(execFile)

function serve(): ChildProcess {
  const folder = mkdtempSync(join(tmpdir(), 'forca-lighthouse-page-'))
  writeFileSync(
    join(folder, 'index.html'),
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Tiny</title><meta name="description" content="A tiny page"></head><body><h1>Tiny page</h1><p>Hello.</p></body></html>'
  )
  return spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {
    cwd: folder,
    stdio: 'ignore'
  })
}

async function answers(): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${PORT}/`)).ok
  } catch {
    return false
  }
}

/** Headless Chromes Forca started for Lighthouse that are still running. */
async function leftoverChromes(): Promise<number> {
  const { stdout } = await run('ps', ['-ax', '-o', 'command='])
  // Only Chrome's own flag: other processes may mention the folder name in their arguments.
  return stdout
    .split('\n')
    .filter((line) => /--user-data-dir=\S*forca-lighthouse\/chrome-/.test(line)).length
}

async function openDialog(page: Page): Promise<void> {
  const badge = page.locator('[data-forca-dev-badge]:visible')
  await expect(badge).toHaveText(`:${PORT} · python http`, { timeout: 45_000 })
  await badge.click()
  await page.locator('[data-forca-lighthouse]:visible').click()
}

test('lighthouse: scores a local page, compares with the last run, stops cleanly', async ({
  orcaPage
}) => {
  test.skip(!existsSync(CHROME), 'Google Chrome is not installed, so Lighthouse cannot run')
  // Why: two real Lighthouse runs in headless Chrome take up to a minute each on a busy machine.
  test.setTimeout(300_000)
  const server = serve()
  try {
    await waitForSessionReady(orcaPage)
    await expect.poll(answers, { timeout: 20_000 }).toBe(true)
    expect(await openTab(orcaPage, `http://127.0.0.1:${PORT}/`)).not.toBe('')
    await openDialog(orcaPage)
    const dialog = orcaPage.locator('[data-forca-lighthouse-dialog]')

    // Stop: the run ends at once and its Chrome goes away.
    await dialog.locator('[data-forca-lighthouse-run]').click()
    await expect(dialog.locator('[data-forca-lighthouse-running]')).toBeVisible()
    await expect.poll(leftoverChromes, { timeout: 30_000 }).toBeGreaterThan(0)
    await dialog.locator('[data-forca-lighthouse-stop]').click()
    await expect(dialog.locator('[data-forca-lighthouse-error="cancelled"]')).toBeVisible()
    await expect.poll(leftoverChromes, { timeout: 15_000 }).toBe(0)

    // A full run: four scores, no change yet.
    await dialog.locator('[data-forca-lighthouse-run]').click()
    const results = dialog.locator('[data-forca-lighthouse-results]')
    await expect(results).toBeVisible({ timeout: 150_000 })
    await expect(results.locator('[data-forca-lighthouse-score]')).toHaveCount(4)
    await expect(results.locator('[data-forca-lighthouse-score="seo"]')).toContainText(/\d+/)
    await expect(results.locator('[data-forca-lighthouse-change]')).toHaveCount(0)
    await expect.poll(leftoverChromes, { timeout: 15_000 }).toBe(0)

    // The next run shows the change from the first for every score and metric.
    await dialog.locator('[data-forca-lighthouse-run]').click()
    await expect(dialog.locator('[data-forca-lighthouse-running]')).toBeVisible()
    await expect(results.locator('[data-forca-lighthouse-change]')).toHaveCount(7, {
      timeout: 150_000
    })
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: `${SCREENSHOTS}/lighthouse.png` })
    }
    await expect.poll(leftoverChromes, { timeout: 15_000 }).toBe(0)

    // The full report opens in a tab of its own.
    await dialog.getByRole('button', { name: 'Open full report' }).click()
    await expect(dialog).toBeHidden()
    await expect(orcaPage.locator('input[aria-label="Search or enter URL"]:visible')).toHaveValue(
      /report-.*\.html/,
      { timeout: 30_000 }
    )
  } finally {
    server.kill()
  }
})
