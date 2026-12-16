import http from 'node:http'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { ensureTerminalVisible, waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (LOCAL-258): each workspace has a fixed `<worktree>.<repo>.forca.localhost`
// address. Forca's proxy forwards it to whatever port the workspace's server uses now, and says
// so when nothing runs there.

const PORT = 51_883
const STABLE_ORIGIN = /^http:\/\/[a-z0-9-]+\.[a-z0-9-]+\.forca\.localhost:\d+$/

function activeWorktree(page: Page): Promise<string> {
  return page.evaluate(() => window.__store?.getState().activeWorktreeId ?? '')
}

async function typeInTerminal(page: Page, text: string): Promise<void> {
  await ensureTerminalVisible(page)
  const terminal = page.locator('.xterm:visible').first()
  await expect(terminal).toBeVisible()
  await terminal.click()
  await page.keyboard.type(text)
  await page.keyboard.press('Enter')
}

async function serverAnswers(): Promise<boolean> {
  try {
    return (await fetch(`http://127.0.0.1:${PORT}/`)).ok
  } catch {
    return false
  }
}

/** The status the proxy gives for the stable origin. Node cannot resolve `*.localhost` names. */
function proxyStatus(origin: string): Promise<number> {
  const url = new URL(origin)
  return new Promise((resolve) => {
    http
      .get(
        { host: '127.0.0.1', port: Number(url.port), path: '/', headers: { host: url.host } },
        (response) => {
          response.resume()
          resolve(response.statusCode ?? 0)
        }
      )
      .on('error', () => resolve(0))
  })
}

test('stable address: reaches the workspace server and says when it stopped', async ({
  orcaPage
}) => {
  // Why: it starts and stops a real server and waits for port scans each time.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  const main = await activeWorktree(orcaPage)
  const origin = await orcaPage.evaluate(
    (worktreeId) => window.api.fleet?.devServer.stableAddress(worktreeId) ?? null,
    main
  )
  expect(origin).toMatch(STABLE_ORIGIN)
  const stableOrigin = origin ?? ''

  await typeInTerminal(orcaPage, `python3 -m http.server ${PORT} --bind 127.0.0.1`)
  await expect.poll(serverAnswers, { timeout: 20_000 }).toBe(true)
  await expect.poll(() => proxyStatus(stableOrigin), { timeout: 20_000 }).toBe(200)

  await orcaPage.evaluate(
    ({ main, url }) =>
      window.__store?.getState().createBrowserTab(main, url, { browserRuntimeEnvironmentId: null }),
    { main, url: `${stableOrigin}/` }
  )
  const badge = orcaPage.locator('[data-forca-dev-badge]:visible')
  await expect(badge).toBeVisible({ timeout: 45_000 })
  await expect(badge).toHaveText(`:${PORT} · python http`)
  await badge.click()
  await expect(
    orcaPage.getByRole('menu').getByRole('menuitem', { name: 'Copy stable address' })
  ).toBeVisible()
  await orcaPage.keyboard.press('Escape')

  // Stop it in its terminal: the proxy says nothing runs, and the badge turns to "stopped".
  await ensureTerminalVisible(orcaPage)
  await orcaPage.locator('.xterm:visible').first().click()
  await orcaPage.keyboard.press('Control+C')
  await expect.poll(serverAnswers, { timeout: 15_000 }).toBe(false)
  await expect.poll(() => proxyStatus(stableOrigin), { timeout: 20_000 }).toBe(503)
  await orcaPage.evaluate(
    ({ main, url }) =>
      window.__store?.getState().createBrowserTab(main, url, { browserRuntimeEnvironmentId: null }),
    { main, url: `${stableOrigin}/` }
  )
  const stopped = orcaPage.locator('[data-forca-stable-host-stopped]:visible')
  await expect(stopped).toBeVisible({ timeout: 20_000 })
  await stopped.click()
  await expect(orcaPage.getByRole('menu')).toContainText('Nothing runs in')
  await expect(orcaPage.getByRole('menu').getByRole('menuitem', { name: 'Start it' })).toBeVisible()
})
