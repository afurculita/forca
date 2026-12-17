import { spawn, type ChildProcess } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { openTab } from './tab-network-pages'

// Forca fork only (LOCAL-282): "Share public link…" on the dev badge asks first, then runs a
// cloudflared quick tunnel and shows a Public chip with Copy link and Stop. The test never opens
// a real tunnel: main runs a fake cloudflared that prints a trycloudflare link and waits.

const PORT = 51_884
const FAKE_URL = 'https://forca-fake-tunnel-link.trycloudflare.com'
const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

/** A fake cloudflared: records its arguments and pid, prints the link, then waits to be killed. */
function writeFakeCloudflared(): { program: string; folder: string } {
  const folder = mkdtempSync(join(tmpdir(), 'forca-fake-cloudflared-'))
  const program = join(folder, 'cloudflared')
  writeFileSync(
    program,
    [
      '#!/bin/sh',
      `echo "$*" > "${folder}/args"`,
      `echo $$ > "${folder}/pid"`,
      'echo "2026-12-17T10:00:00Z INF Requesting new quick Tunnel on trycloudflare.com..." >&2',
      `echo "2026-12-17T10:00:01Z INF |  ${FAKE_URL}  |" >&2`,
      'exec sleep 600',
      ''
    ].join('\n')
  )
  chmodSync(program, 0o755)
  return { program, folder }
}

function serve(): ChildProcess {
  return spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {
    cwd: mkdtempSync(join(tmpdir(), 'forca-public-link-')),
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

/** True while the fake cloudflared that wrote `folder/pid` still runs. */
function fakeRuns(folder: string): boolean {
  const pidFile = join(folder, 'pid')
  if (!existsSync(pidFile)) {
    return false
  }
  try {
    process.kill(Number(readFileSync(pidFile, 'utf8').trim()), 0)
    return true
  } catch {
    return false
  }
}

async function shareFromBadge(page: Page): Promise<void> {
  const badge = page.locator('[data-forca-dev-badge]:visible')
  await expect(badge).toHaveText(`:${PORT} · python http`, { timeout: 45_000 })
  await badge.click()
  await page.locator('[data-forca-public-link]:visible').click()
  const dialog = page.locator('[data-forca-public-link-dialog]')
  await expect(dialog.locator('[data-forca-public-link-warning]')).toContainText(
    'Anyone with the link can open this app'
  )
  await expect(dialog.locator('[data-forca-public-link-confirm]')).toBeEnabled()
  await dialog.locator('[data-forca-public-link-minutes="30"]').click()
  await dialog.locator('[data-forca-public-link-confirm]').click()
  await expect(dialog).toBeHidden()
}

test('public link: confirm, chip, copy, stop, and stop when the server stops', async ({
  orcaPage,
  electronApp
}) => {
  // Why: the page waits for a port scan before its dev badge shows, twice.
  test.setTimeout(150_000)
  const fake = writeFakeCloudflared()
  await electronApp.evaluate((_electron, program) => {
    Reflect.set(globalThis, '__forcaFakeCloudflared', program)
  }, fake.program)
  const server = serve()
  try {
    await waitForSessionReady(orcaPage)
    await expect.poll(answers, { timeout: 20_000 }).toBe(true)
    expect(await openTab(orcaPage, `http://127.0.0.1:${PORT}/`)).not.toBe('')

    // Cancel first: nothing starts without the user's yes.
    const badge = orcaPage.locator('[data-forca-dev-badge]:visible')
    await expect(badge).toHaveText(`:${PORT} · python http`, { timeout: 45_000 })
    await badge.click()
    await orcaPage.locator('[data-forca-public-link]:visible').click()
    const dialog = orcaPage.locator('[data-forca-public-link-dialog]')
    await expect(dialog).toBeVisible()
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: `${SCREENSHOTS}/public-link-confirm.png` })
    }
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toBeHidden()
    expect(existsSync(join(fake.folder, 'pid'))).toBe(false)

    // Share: the fake runs with a tunnel to localhost and the chip shows the link.
    await shareFromBadge(orcaPage)
    const chip = orcaPage.locator('[data-forca-public-chip]:visible')
    await expect(chip).toHaveText('Public')
    await expect.poll(() => fakeRuns(fake.folder)).toBe(true)
    expect(readFileSync(join(fake.folder, 'args'), 'utf8').trim()).toBe(
      `tunnel --no-autoupdate --grace-period 1s --url http://localhost:${PORT} --http-host-header localhost:${PORT}`
    )
    await expect
      .poll(() => electronApp.evaluate(({ clipboard }) => clipboard.readText()))
      .toBe(FAKE_URL)

    await electronApp.evaluate(({ clipboard }) => clipboard.writeText(''))
    await chip.click()
    await expect(orcaPage.locator('[data-forca-public-chip-url]:visible')).toHaveText(FAKE_URL)
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: `${SCREENSHOTS}/public-link-chip.png` })
    }
    await orcaPage.locator('[data-forca-public-chip-copy]:visible').click()
    await expect
      .poll(() => electronApp.evaluate(({ clipboard }) => clipboard.readText()))
      .toBe(FAKE_URL)

    // Stop: the chip goes and the fake cloudflared is gone.
    await chip.click()
    await orcaPage.locator('[data-forca-public-chip-stop]:visible').click()
    await expect(chip).toHaveCount(0)
    await expect.poll(() => fakeRuns(fake.folder), { timeout: 10_000 }).toBe(false)

    // Share again, then stop the server: the tunnel stops with it.
    await shareFromBadge(orcaPage)
    await expect(chip).toHaveText('Public')
    await expect.poll(() => fakeRuns(fake.folder)).toBe(true)
    server.kill()
    await expect.poll(() => fakeRuns(fake.folder), { timeout: 20_000 }).toBe(false)
    await expect(chip).toHaveCount(0)
  } finally {
    server.kill()
  }
})
