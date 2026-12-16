import { createServer, type Server } from 'node:http'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-266): a local page whose request is blocked by CORS gets a plain-English
// note in its red error count's menu: which API refused it and the origin to allow.

async function listen(handler: Parameters<typeof createServer>[1]): Promise<{
  server: Server
  port: number
}> {
  const server = createServer(handler)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('test server has no port')
  }
  return { server, port: address.port }
}

test('request errors: a CORS block is explained in the error count menu', async ({ orcaPage }) => {
  // Why: the page load waits for the guest to start and for main's batched count update.
  test.setTimeout(90_000)
  // An API without CORS headers.
  const api = await listen((_request, response) => {
    response.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}')
  })
  const page = await listen((_request, response) => {
    response
      .writeHead(200, { 'content-type': 'text/html' })
      .end(
        `<!doctype html><title>CORS 266</title><script>fetch('http://127.0.0.1:${api.port}/api/cart')</script>`
      )
  })
  try {
    await waitForSessionReady(orcaPage)
    const tabId = await orcaPage.evaluate((url) => {
      const state = window.__store?.getState()
      return (
        state?.createBrowserTab(state.activeWorktreeId ?? '', url, {
          browserRuntimeEnvironmentId: null
        })?.id ?? ''
      )
    }, `http://127.0.0.1:${page.port}/`)
    const count = orcaPage.locator(`[data-tab-id="${tabId}"] [data-forca-page-errors]`)
    await expect(count).toBeVisible({ timeout: 30_000 })
    await count.click()
    const note = orcaPage.getByRole('menu').locator('[data-forca-request-error="cors"]')
    await expect(note).toContainText(`The API at :${api.port} does not allow this page's origin.`)
    await expect(note).toContainText(`Add http://127.0.0.1:${page.port} to its CORS allow list`)
  } finally {
    api.server.close()
    page.server.close()
  }
})
