import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { ensureTerminalVisible, waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-259): the stable `*.forca.localhost` names also answer over https, with
// Forca's own certificate. Forca's tabs trust it without any keychain change, so the page loads
// as a real secure page (no certificate warning) and can register a service worker.

const PORT = 51_889
const HTTPS_ORIGIN = /^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.forca\.localhost:\d+$/
const TITLE = 'Forca https fixture'
const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOTS

function activeWorktree(page: Page): Promise<string> {
  return page.evaluate(() => window.__store?.getState().activeWorktreeId ?? '')
}

async function serverAnswers(): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${PORT}/`)).ok
  } catch {
    return false
  }
}

/** Runs a script in the tab showing `origin`; null while no such tab has loaded. */
function inPage(orca: Page, origin: string, script: string): Promise<unknown> {
  return orca.evaluate(
    async ({ origin, script }): Promise<unknown> => {
      const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
        (candidate) => {
          try {
            return candidate.getURL().startsWith(origin)
          } catch {
            return false
          }
        }
      )
      if (!webview) {
        return null
      }
      try {
        return await webview.executeJavaScript(script, true)
      } catch {
        return null
      }
    },
    { origin, script }
  )
}

test('https stable address: loads in a Forca tab as a trusted secure page', async ({
  orcaPage
}) => {
  // Why: it starts a real server and waits for a port scan and a page load.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  const main = await activeWorktree(orcaPage)
  const origin = await orcaPage.evaluate(
    (worktreeId) => window.api.fleet?.devServer.stableAddress(worktreeId, 'https') ?? null,
    main
  )
  expect(origin).toMatch(HTTPS_ORIGIN)
  const httpsOrigin = origin ?? ''

  const site = mkdtempSync(path.join(tmpdir(), 'forca-https-site-'))
  writeFileSync(
    path.join(site, 'index.html'),
    `<!doctype html><title>${TITLE}</title><h1>hello over https</h1>`
  )
  writeFileSync(path.join(site, 'sw.js'), "self.addEventListener('fetch', () => {})\n")
  await ensureTerminalVisible(orcaPage)
  const terminal = orcaPage.locator('.xterm:visible').first()
  await terminal.click()
  await orcaPage.keyboard.type(
    `python3 -m http.server ${PORT} --bind 127.0.0.1 --directory '${site}'`
  )
  await orcaPage.keyboard.press('Enter')
  await expect.poll(serverAnswers, { timeout: 20_000 }).toBe(true)

  await orcaPage.evaluate(
    ({ main, url }) =>
      window.__store?.getState().createBrowserTab(main, url, { browserRuntimeEnvironmentId: null }),
    { main, url: `${httpsOrigin}/` }
  )
  // The page itself loads: a certificate warning would leave no fixture title.
  await expect
    .poll(() => inPage(orcaPage, httpsOrigin, 'document.title'), { timeout: 45_000 })
    .toBe(TITLE)
  expect(
    await inPage(orcaPage, httpsOrigin, '[location.protocol, window.isSecureContext].join(" ")')
  ).toBe('https: true')
  // Chromium refuses service workers on a page with any certificate error.
  expect(
    await inPage(
      orcaPage,
      httpsOrigin,
      "navigator.serviceWorker.register('/sw.js').then(() => 'registered', (error) => String(error))"
    )
  ).toBe('registered')

  const badge = orcaPage.locator('[data-forca-dev-badge]:visible')
  await expect(badge).toBeVisible({ timeout: 45_000 })
  await badge.click()
  const item = orcaPage.getByRole('menu').locator('[data-forca-copy-https-address]')
  await expect(item).toContainText('Copy https address')
  await expect(item).toContainText('Trusted only inside Forca')
  if (SCREENSHOTS) {
    await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'stable-hosts-https.png') })
  }
  await orcaPage.keyboard.press('Escape')
  await ensureTerminalVisible(orcaPage)
  await orcaPage.locator('.xterm:visible').first().click()
  await orcaPage.keyboard.press('Control+C')
})
