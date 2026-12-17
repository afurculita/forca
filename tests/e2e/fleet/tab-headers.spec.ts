import type { ServerResponse } from 'node:http'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { listen, openNetworkMenu, openTab, runIn } from './tab-network-pages'

// Forca fork only (LOCAL-276): extra request headers for one tab go to its own site only,
// unless the person sends them everywhere; "Disable cache" makes a cached file load again.

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*'
}

function echo(response: ServerResponse, headers: Record<string, unknown>): void {
  response.writeHead(200, { 'content-type': 'application/json', ...CORS })
  response.end(JSON.stringify(headers))
}

// The X-Debug header the server at `base` got, or null without one.
const xDebugAt = (base: string): string => `(async () => {
  const headers = await (await fetch('${base}/echo?' + Math.random())).json()
  return headers['x-debug'] ?? null
})()`

test('tab headers: sent to the tab’s own site, everywhere when asked, cache off', async ({
  orcaPage,
  electronApp
}) => {
  // Why: two tabs load, and the dialog is used twice through the page menu and the chip.
  test.setTimeout(120_000)
  let cachedHits = 0
  const site = await listen((request, response) => {
    if (request.method === 'OPTIONS') {
      response.writeHead(204, CORS).end()
    } else if (request.url?.startsWith('/echo')) {
      echo(response, request.headers)
    } else if (request.url?.startsWith('/cached')) {
      cachedHits += 1
      response.writeHead(200, { 'cache-control': 'max-age=3600' }).end('cached')
    } else {
      response
        .writeHead(200, { 'content-type': 'text/html' })
        .end('<!doctype html><title>H</title>')
    }
  })
  const api = await listen((request, response) => {
    if (request.method === 'OPTIONS') {
      response.writeHead(204, CORS).end()
      return
    }
    echo(response, request.headers)
  })
  const own = `http://127.0.0.1:${site.port}`
  const other = `http://127.0.0.1:${api.port}`
  const mine = `${own}/?tab=mine`
  const plain = `${own}/?tab=plain`
  const header = (url: string, base: string) =>
    runIn(electronApp, url, xDebugAt(base)).catch(() => 'failed')
  const loadCached = (url: string) =>
    runIn(electronApp, url, `fetch('/cached').then((r) => r.text())`).catch(() => 'failed')
  try {
    await waitForSessionReady(orcaPage)
    expect(await openTab(orcaPage, plain)).not.toBe('')
    await expect.poll(() => header(plain, own), { timeout: 30_000 }).toBeNull()
    expect(await openTab(orcaPage, mine)).not.toBe('')
    await expect.poll(() => header(mine, own), { timeout: 30_000 }).toBeNull()

    await openNetworkMenu(orcaPage)
    await orcaPage.locator('[data-forca-tab-headers-item]:visible').click()
    const dialog = orcaPage.locator('[data-forca-tab-headers-dialog]:visible')
    await expect(dialog).toContainText(`Now sent only to ${own}.`)
    await dialog.getByLabel('Header name').fill('X-Debug')
    await dialog.getByLabel('Header value').fill('on-276')
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(dialog).toHaveCount(0)
    const chip = orcaPage.locator('[data-forca-tab-requests]:visible')
    await expect(chip).toHaveText('1 header')

    // Only this tab, and only its own site.
    expect(await header(mine, own)).toBe('on-276')
    expect(await header(mine, other)).toBeNull()
    expect(await header(plain, own)).toBeNull()

    // The chip opens the same dialog: send them everywhere.
    await chip.click()
    await dialog.locator('[data-forca-tab-headers-everywhere]').click()
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(dialog).toHaveCount(0)
    await expect.poll(() => header(mine, other)).toBe('on-276')
    expect(await header(mine, own)).toBe('on-276')

    // Disable cache: a file cached for an hour is fetched again.
    expect(await loadCached(mine)).toBe('cached')
    expect(await loadCached(mine)).toBe('cached')
    expect(cachedHits).toBe(1)
    await openNetworkMenu(orcaPage)
    await orcaPage.locator('[data-forca-tab-disable-cache-item]:visible').click()
    await expect(chip).toHaveText('1 header · no cache')
    expect(await loadCached(mine)).toBe('cached')
    expect(cachedHits).toBe(2)
  } finally {
    site.server.close()
    api.server.close()
  }
})
