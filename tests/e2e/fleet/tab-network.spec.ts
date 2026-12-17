import { createServer, type Server } from 'node:http'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-273): the page menu's Network submenu slows one tab or takes it
// offline, the address bar shows it while it lasts, and other tabs are not touched.

async function listen(): Promise<{ server: Server; port: number }> {
  const server = createServer((request, response) => {
    if (request.url?.startsWith('/data')) {
      response.writeHead(200, { 'content-type': 'text/plain' }).end('x'.repeat(1000))
      return
    }
    response
      .writeHead(200, { 'content-type': 'text/html' })
      .end('<!doctype html><title>Net</title>')
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('test server has no port')
  }
  return { server, port: address.port }
}

/** Runs `code` in the page whose address is exactly `url`. */
function runIn(electronApp: ElectronApplication, url: string, code: string): Promise<unknown> {
  return electronApp.evaluate(
    async ({ webContents }, args) => {
      const guest = webContents
        .getAllWebContents()
        .find((contents) => contents.getType() === 'webview' && contents.getURL() === args.url)
      if (!guest) {
        throw new Error(`no page at ${args.url}`)
      }
      return guest.executeJavaScript(args.code, true)
    },
    { url, code }
  )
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

function openTab(page: Page, url: string): Promise<string> {
  return page.evaluate((address) => {
    const state = window.__store?.getState()
    return (
      state?.createBrowserTab(state.activeWorktreeId ?? '', address, {
        browserRuntimeEnvironmentId: null
      })?.id ?? ''
    )
  }, url)
}

async function pickSpeed(page: Page, speed: string): Promise<void> {
  await page.getByRole('button', { name: 'Browser menu' }).locator('visible=true').click()
  await page.locator('[data-forca-tab-network-menu]:visible').click()
  await page.locator(`[data-forca-tab-speed-option="${speed}"]:visible`).click()
}

test('tab network: slow 3G and offline for one tab, shown in its address bar', async ({
  orcaPage,
  electronApp
}) => {
  // Why: two tabs load, and each slow 3G fetch waits two seconds on purpose.
  test.setTimeout(120_000)
  const site = await listen()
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

    // The chip puts the tab back to no limit.
    await chip.click()
    await expect(chip).toHaveCount(0)
    await expect.poll(() => timed(mine)).toBeGreaterThan(0)
    expect(await timed(mine)).toBeLessThan(1_500)
  } finally {
    site.server.close()
  }
})
