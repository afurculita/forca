import { createServer, type Server } from 'node:http'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-262): a tab whose page is served from this Mac shows a red count of
// console errors and failed requests since the page last loaded. A missing favicon is not counted.

const BROKEN_PAGE = `<!doctype html><title>Broken</title><script>
  console.error('boom')
  fetch('/missing-api')
  setTimeout(() => { throw new Error('uncaught boom') })
</script>`
const CLEAN_PAGE = '<!doctype html><title>Clean</title><p>fine</p>'

async function startServer(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    if (request.url === '/broken') {
      response.writeHead(200, { 'content-type': 'text/html' }).end(BROKEN_PAGE)
    } else if (request.url === '/clean') {
      response.writeHead(200, { 'content-type': 'text/html' }).end(CLEAN_PAGE)
    } else {
      response.writeHead(404).end('not found')
    }
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('test server has no port')
  }
  return { server, base: `http://127.0.0.1:${address.port}` }
}

function openPage(page: Page, url: string): Promise<string> {
  return page.evaluate((url) => {
    const state = window.__store?.getState()
    const worktreeId = state?.activeWorktreeId ?? ''
    return state?.createBrowserTab(worktreeId, url, { browserRuntimeEnvironmentId: null })?.id ?? ''
  }, url)
}

test('page errors: a local tab counts errors and failed requests', async ({ orcaPage }) => {
  // Why: each page load waits for the guest to start and for main's batched count update.
  test.setTimeout(90_000)
  const { server, base } = await startServer()
  try {
    await waitForSessionReady(orcaPage)
    const tabId = await openPage(orcaPage, `${base}/broken`)
    expect(tabId).not.toBe('')
    const count = orcaPage.locator(`[data-tab-id="${tabId}"] [data-forca-page-errors]`)
    // console.error + the uncaught error + the 404 for /missing-api; the favicon 404 is left out.
    await expect(count).toHaveText('3', { timeout: 30_000 })
    await expect(count).toHaveAttribute('aria-label', /2 console errors · 1 failed requests/)

    // A clean page in the same tab starts the count over.
    const address = orcaPage.locator('input[aria-label="Search or enter URL"]:visible').first()
    await address.click()
    await address.fill(`${base}/clean`)
    await address.press('Enter')
    await expect(count).toBeHidden({ timeout: 30_000 })
  } finally {
    server.close()
  }
})
