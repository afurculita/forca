import { createServer, type RequestListener, type Server } from 'node:http'
import type { ElectronApplication, Page } from '@stablyai/playwright-test'

// Forca fork only: local test servers and page helpers for the per-tab network tests
// (LOCAL-273, LOCAL-276, LOCAL-277).

export async function listen(handler: RequestListener): Promise<{ server: Server; port: number }> {
  const server = createServer(handler)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('test server has no port')
  }
  return { server, port: address.port }
}

/** Runs `code` in the page whose address is exactly `url`. */
export function runIn(
  electronApp: ElectronApplication,
  url: string,
  code: string
): Promise<unknown> {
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

/** Opens `url` in a new browser tab of the active workspace. Returns the tab id. */
export function openTab(page: Page, url: string): Promise<string> {
  return page.evaluate((address) => {
    const state = window.__store?.getState()
    return (
      state?.createBrowserTab(state.activeWorktreeId ?? '', address, {
        browserRuntimeEnvironmentId: null
      })?.id ?? ''
    )
  }, url)
}

/** Opens the visible tab's page menu and its Network submenu. */
export async function openNetworkMenu(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Browser menu' }).locator('visible=true').click()
  await page.locator('[data-forca-tab-network-menu]:visible').click()
}
