import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { listen, openNetworkMenu, openTab, runIn } from './tab-network-pages'

// Forca fork only (LOCAL-277): "Switch API…" sends one tab's calls to a "production" API to a
// local one instead, path and query kept; other tabs still reach production.

test('tab API switch: one tab’s API calls go to the local server', async ({
  orcaPage,
  electronApp
}) => {
  // Why: two tabs load, and the dialog is used twice through the page menu and the chip.
  test.setTimeout(120_000)
  const hits = { production: 0, local: 0 }
  const api = (name: keyof typeof hits) =>
    listen((request, response) => {
      hits[name] += 1
      response
        .writeHead(200, { 'content-type': 'text/plain', 'access-control-allow-origin': '*' })
        .end(`${name} ${request.url}`)
    })
  const front = await listen((_request, response) => {
    response
      .writeHead(200, { 'content-type': 'text/html' })
      .end('<!doctype html><title>App</title>')
  })
  const production = await api('production')
  const local = await api('local')
  const productionBase = `http://127.0.0.1:${production.port}`
  const localBase = `http://127.0.0.1:${local.port}`
  const mine = `http://127.0.0.1:${front.port}/?tab=mine`
  const other = `http://127.0.0.1:${front.port}/?tab=other`
  const call = (url: string) =>
    runIn(electronApp, url, `fetch('${productionBase}/api/cart?id=3').then((r) => r.text())`).catch(
      () => 'failed'
    )
  try {
    await waitForSessionReady(orcaPage)
    expect(await openTab(orcaPage, other)).not.toBe('')
    await expect.poll(() => call(other), { timeout: 30_000 }).toBe('production /api/cart?id=3')
    expect(await openTab(orcaPage, mine)).not.toBe('')
    await expect.poll(() => call(mine), { timeout: 30_000 }).toBe('production /api/cart?id=3')

    await openNetworkMenu(orcaPage)
    await orcaPage.locator('[data-forca-tab-routes-item]:visible').click()
    const dialog = orcaPage.locator('[data-forca-tab-routes-dialog]:visible')
    await dialog.getByLabel('Requests to').fill(productionBase)
    await dialog.getByLabel('Go to').fill(localBase)
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(dialog).toHaveCount(0)
    const chip = orcaPage.locator('[data-forca-tab-routes]:visible')
    await expect(chip).toHaveText(`API → 127.0.0.1:${local.port}`)

    const productionHits = hits.production
    expect(await call(mine)).toBe('local /api/cart?id=3')
    expect(hits.production).toBe(productionHits)
    // Only the tab where it is set.
    expect(await call(other)).toBe('production /api/cart?id=3')

    // The chip opens the dialog; removing the switch sends the tab to production again.
    await chip.click()
    await dialog.getByRole('button', { name: 'Remove switch' }).click()
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(chip).toHaveCount(0)
    expect(await call(mine)).toBe('production /api/cart?id=3')
  } finally {
    front.server.close()
    production.server.close()
    local.server.close()
  }
})
