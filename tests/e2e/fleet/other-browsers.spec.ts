import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { listen, openTab } from './tab-network-pages'

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

// Forca fork only (LOCAL-283): the page menu's "Open in" lists the browsers installed on this
// Mac and opens the page in one with `open -a`. In e2e main records the `open` arguments instead
// of launching the browser.

test('open in: lists installed browsers and opens the page in Safari', async ({
  orcaPage,
  electronApp
}) => {
  test.skip(process.platform !== 'darwin', 'Only macOS lists other browsers')
  // Why: the page loads in a fresh guest before its menu can open.
  test.setTimeout(90_000)
  const site = await listen((_request, response) => {
    response.writeHead(200, { 'content-type': 'text/html' }).end('<title>Other</title><p>hi</p>')
  })
  const url = `http://127.0.0.1:${site.port}/other?x=1`
  try {
    await waitForSessionReady(orcaPage)
    expect(await openTab(orcaPage, url)).not.toBe('')
    await orcaPage.getByRole('button', { name: 'Browser menu' }).locator('visible=true').click()
    await orcaPage.locator('[data-forca-open-in-browser-menu]:visible').click()
    // Safari ships with every Mac, so it is always in the list.
    const safari = orcaPage.locator('[data-forca-open-in-browser="safari"]:visible')
    await expect(safari).toHaveText('Safari')
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: `${SCREENSHOTS}/other-browsers.png` })
    }
    await safari.click()
    await expect
      .poll(() =>
        electronApp.evaluate((): unknown => Reflect.get(globalThis, '__forcaOpenedInBrowser'))
      )
      .toEqual([['-a', '/Applications/Safari.app', url]])
  } finally {
    site.server.close()
  }
})
