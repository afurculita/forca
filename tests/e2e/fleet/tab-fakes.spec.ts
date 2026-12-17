import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { listen, openNetworkMenu, openTab, runIn } from './tab-network-pages'

// Forca fork only (LOCAL-274): a request picked in Network › Requests gets a fake answer in this
// tab only; the server never sees the faked call, and other tabs still reach it.

test('fake response: one tab’s request gets the edited answer', async ({
  orcaPage,
  electronApp
}) => {
  // Why: two tabs load, and the requests and fakes dialogs are used several times.
  test.setTimeout(150_000)
  let cartHits = 0
  const site = await listen((request, response) => {
    if (request.url?.startsWith('/api/cart')) {
      cartHits += 1
      response.writeHead(200, { 'content-type': 'application/json' }).end('{"items":[1]}')
      return
    }
    response
      .writeHead(200, { 'content-type': 'text/html' })
      .end('<!doctype html><title>Shop</title>')
  })
  const mine = `http://127.0.0.1:${site.port}/?tab=mine`
  const other = `http://127.0.0.1:${site.port}/?tab=other`
  const cart = (url: string) =>
    runIn(
      electronApp,
      url,
      `fetch('/api/cart?id=3').then(async (r) => r.status + ' ' + (await r.text()))`
    ).catch(() => 'failed')
  // Nothing listens on port 9: only a fake can answer, and it must allow this origin (CORS).
  const user = (url: string) =>
    runIn(
      electronApp,
      url,
      `fetch('http://127.0.0.1:9/v1/user').then(async (r) => r.status + ' ' + (await r.text()))`
    ).catch(() => 'failed')
  try {
    await waitForSessionReady(orcaPage)
    expect(await openTab(orcaPage, other)).not.toBe('')
    await expect.poll(() => cart(other), { timeout: 30_000 }).toBe('200 {"items":[1]}')
    expect(await openTab(orcaPage, mine)).not.toBe('')
    await expect.poll(() => cart(mine), { timeout: 30_000 }).toBe('200 {"items":[1]}')

    // The request list records while it is open.
    await openNetworkMenu(orcaPage)
    await orcaPage.locator('[data-forca-tab-requests-item]:visible').click()
    const requests = orcaPage.locator('[data-forca-tab-requests-dialog]:visible')
    await expect(requests).toBeVisible()
    const row = requests.locator(
      `[data-forca-tab-request-row="http://127.0.0.1:${site.port}/api/cart?id=3"]`
    )
    await expect
      .poll(
        async () => {
          await cart(mine)
          return row.count()
        },
        { timeout: 30_000 }
      )
      .toBeGreaterThan(0)
    await row.first().click({ button: 'right' })
    await orcaPage.locator('[data-forca-tab-request-action="fake"]:visible').click()

    // The editor starts from the request's own answer.
    const fakes = orcaPage.locator('[data-forca-tab-fakes-dialog]:visible')
    await expect(fakes.getByLabel('Address')).toHaveValue('/api/cart')
    await expect(fakes.getByLabel('Status')).toHaveValue('200')
    await expect(fakes.getByLabel('Body')).toHaveValue('{"items":[1]}')
    await fakes.getByLabel('Status').fill('500')
    await fakes.getByLabel('Body').fill('{"error":"down"}')
    await fakes.getByRole('button', { name: 'Save and turn on' }).click()
    await expect(fakes.locator('[data-forca-fake-row]')).toHaveCount(1)

    // A second fake, for a server that does not exist, from "New fake".
    await fakes.getByRole('button', { name: 'New fake' }).click()
    await fakes.getByLabel('Address').fill('http://127.0.0.1:9/v1/user')
    await fakes.getByLabel('Body').fill('{"name":"Ada"}')
    await fakes.getByRole('button', { name: 'Save and turn on' }).click()
    await expect(fakes.locator('[data-forca-fake-row]')).toHaveCount(2)
    await fakes.getByRole('button', { name: 'Done' }).click()
    await expect(fakes).toHaveCount(0)
    await expect(orcaPage.locator('[data-forca-tab-fakes]:visible')).toHaveText('2 fakes')

    const hits = cartHits
    expect(await cart(mine)).toBe('500 {"error":"down"}')
    expect(cartHits).toBe(hits)
    expect(await user(mine)).toBe('200 {"name":"Ada"}')
    // Only the tab where they are on.
    expect(await cart(other)).toBe('200 {"items":[1]}')
    expect(await user(other)).toBe('failed')

    // The chip opens the list; turning the cart fake off lets the server answer again, and
    // the fake stays saved for the project.
    await orcaPage.locator('[data-forca-tab-fakes]:visible').click()
    await fakes
      .locator('[data-forca-fake-row]', { hasText: '/api/cart' })
      .getByRole('checkbox')
      .click()
    await expect(orcaPage.locator('[data-forca-tab-fakes]:visible')).toHaveText(
      'Fake GET /v1/user → 200'
    )
    expect(await cart(mine)).toBe('200 {"items":[1]}')
    await expect(fakes.locator('[data-forca-fake-row]')).toHaveCount(2)
  } finally {
    site.server.close()
  }
})
