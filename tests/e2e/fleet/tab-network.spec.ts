import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { listen, openNetworkMenu, openTab, runIn } from './tab-network-pages'

// Forca fork only (LOCAL-273): the page menu's Network submenu slows one tab or takes it
// offline, the address bar shows it while it lasts, and other tabs are not touched.

function siteHandler(): Parameters<typeof listen>[0] {
  return (request, response) => {
    if (request.url?.startsWith('/data')) {
      response.writeHead(200, { 'content-type': 'text/plain' }).end('x'.repeat(1000))
      return
    }
    response
      .writeHead(200, { 'content-type': 'text/html' })
      .end('<!doctype html><title>Net</title>')
  }
}

// Milliseconds one small fetch takes, or -1 when it fails.
const TIMED_FETCH = `(async () => {
  const start = performance.now()
  try {
    await (await fetch('/data?' + Math.random())).text()
    return performance.now() - start
  } catch {
    return -1
  }
})()`

async function pickSpeed(page: Page, speed: string): Promise<void> {
  await openNetworkMenu(page)
  await page.locator(`[data-forca-tab-speed-option="${speed}"]:visible`).click()
}

test('tab network: slow 3G and offline for one tab, shown in its address bar', async ({
  orcaPage,
  electronApp
}) => {
  // Why: two tabs load, and each slow 3G fetch waits two seconds on purpose.
  test.setTimeout(120_000)
  const site = await listen(siteHandler())
  const other = `http://127.0.0.1:${site.port}/?tab=other`
  const mine = `http://127.0.0.1:${site.port}/?tab=mine`
  const timed = (url: string) => runIn(electronApp, url, TIMED_FETCH).catch(() => null)
  try {
    await waitForSessionReady(orcaPage)
    expect(await openTab(orcaPage, other)).not.toBe('')
    await expect.poll(() => timed(other), { timeout: 30_000 }).toBeGreaterThan(0)
    expect(await openTab(orcaPage, mine)).not.toBe('')
    await expect.poll(() => timed(mine), { timeout: 30_000 }).toBeGreaterThan(0)

    await pickSpeed(orcaPage, 'slow-3g')
    const chip = orcaPage.locator('[data-forca-tab-speed]:visible')
    await expect(chip).toHaveAttribute('data-forca-tab-speed', 'slow-3g')
    await expect(chip).toContainText('Slow 3G')
    // Slow 3G adds two seconds to each request; the other tab stays fast.
    expect(await timed(mine)).toBeGreaterThan(1_500)
    expect(await timed(other)).toBeLessThan(1_500)

    await pickSpeed(orcaPage, 'offline')
    await expect(chip).toHaveAttribute('data-forca-tab-speed', 'offline')
    await expect.poll(() => timed(mine)).toBe(-1)
    expect(await timed(other)).toBeGreaterThan(0)

    // The token's ✕ puts the tab back to no limit.
    await orcaPage.locator('[data-forca-pill-undo="speed"]:visible').click()
    await expect(chip).toHaveCount(0)
    await expect.poll(() => timed(mine)).toBeGreaterThan(0)
    expect(await timed(mine)).toBeLessThan(1_500)
  } finally {
    site.server.close()
  }
})
