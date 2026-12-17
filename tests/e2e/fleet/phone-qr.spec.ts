import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { openTab } from './tab-network-pages'

// Forca fork only (LOCAL-281): the dev badge's "Open on your phone…" shows a QR code with this
// Mac's network address and the server's port. A server that listens on loopback only gets a
// fix for its tool instead of a QR code a phone could not open.

const LOOPBACK_PORT = 51_881
const NETWORK_PORT = 51_882
const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

function serve(port: number, bind: string): ChildProcess {
  return spawn('python3', ['-m', 'http.server', String(port), '--bind', bind], {
    // An empty folder: the server lists it as the page.
    cwd: mkdtempSync(join(tmpdir(), 'forca-phone-qr-')),
    stdio: 'ignore'
  })
}

async function answers(port: number): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${port}/`)).ok
  } catch {
    return false
  }
}

async function openPhoneDialog(page: Page, port: number): Promise<void> {
  const badge = page.locator('[data-forca-dev-badge]:visible')
  await expect(badge).toHaveText(`:${port} · python http`, { timeout: 45_000 })
  await badge.click()
  await page.locator('[data-forca-phone-qr]:visible').click()
}

test('phone QR: network address for a server on the network, a fix for a loopback one', async ({
  orcaPage
}) => {
  // Why: each page waits for a port scan before its dev badge shows.
  test.setTimeout(120_000)
  const servers = [serve(LOOPBACK_PORT, '127.0.0.1'), serve(NETWORK_PORT, '0.0.0.0')]
  try {
    await waitForSessionReady(orcaPage)
    await expect.poll(() => answers(LOOPBACK_PORT), { timeout: 20_000 }).toBe(true)
    await expect.poll(() => answers(NETWORK_PORT), { timeout: 20_000 }).toBe(true)
    const dialog = orcaPage.locator('[data-forca-phone-qr-dialog]')

    // Loopback only: no QR code, and the python command that listens on the network.
    expect(await openTab(orcaPage, `http://127.0.0.1:${LOOPBACK_PORT}/`)).not.toBe('')
    await openPhoneDialog(orcaPage, LOOPBACK_PORT)
    await expect(dialog.locator('[data-forca-phone-qr-loopback]')).toContainText(
      `python3 -m http.server ${LOOPBACK_PORT} --bind 0.0.0.0`
    )
    await expect(dialog.locator('[data-forca-phone-qr-image]')).toHaveCount(0)
    await orcaPage.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    // On every interface: the QR code holds this Mac's LAN address, the port and the path.
    expect(await openTab(orcaPage, `http://localhost:${NETWORK_PORT}/?q=1`)).not.toBe('')
    const lan = await orcaPage.evaluate(
      async () => (await window.api.fleet?.devServer.lanAddress()) ?? null
    )
    await openPhoneDialog(orcaPage, NETWORK_PORT)
    if (lan) {
      await expect(dialog.locator('[data-forca-phone-qr-address]')).toHaveText(
        `http://${lan}:${NETWORK_PORT}/?q=1`
      )
      await expect(dialog.locator('[data-forca-phone-qr-image]')).toHaveAttribute(
        'src',
        /^data:image\/png;base64,/
      )
    } else {
      await expect(dialog).toContainText('not on a Wi-Fi or wired network')
    }
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: `${SCREENSHOTS}/phone-qr.png` })
    }
  } finally {
    for (const server of servers) {
      server.kill()
    }
  }
})
