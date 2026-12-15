import { createServer, type Server } from 'node:http'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { activeRepo, shownSpace, turnSpacesOn } from './spaces-e2e-helpers'

// Forca fork only (fleet/SEAMS.md, "Page freeze and Keep loaded"): a space tab stays loaded while
// you move between workspaces; out of sight a while it is paused and wakes as it was; a tab kept
// loaded keeps running. The page server counts loads and the page's ticks, so a reload shows up as
// a second load and a pause as ticks that stop.

function countingServer(): Promise<{
  server: Server
  base: string
  hits: () => number
  ticks: () => number
}> {
  let hits = 0
  let ticks = 0
  const server = createServer((request, response) => {
    if (request.url === '/space') {
      hits += 1
    }
    if (request.url === '/tick') {
      ticks += 1
      response.end('ok')
      return
    }
    response.setHeader('content-type', 'text/html')
    response.end(
      '<title>Space page</title><h1 style="margin:40px">Space page</h1>' +
        '<script>setInterval(() => fetch("/tick"), 100)</script>'
    )
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, base: `http://127.0.0.1:${port}`, hits: () => hits, ticks: () => ticks })
    })
  })
}

/** Page ticks over a second and a half: about 15 when running, 0 when paused. */
async function tickRate(page: Page, ticks: () => number): Promise<number> {
  const start = ticks()
  await page.waitForTimeout(1500)
  return ticks() - start
}

function activeWorktree(page: Page): Promise<string> {
  return page.evaluate(() => window.__store?.getState().activeWorktreeId ?? '')
}

test('a space tab stays loaded, pauses out of sight, and a kept one keeps running', async ({
  orcaPage,
  electronApp
}) => {
  const { server, base, hits, ticks } = await countingServer()
  try {
    // Pause after two seconds out of sight instead of five minutes.
    await electronApp.evaluate(() => {
      process.env.FORCA_PAGE_FREEZE_AFTER_MS = '2000'
    })
    await waitForSessionReady(orcaPage)
    const first = await activeRepo(orcaPage)
    const main = await activeWorktree(orcaPage)
    await turnSpacesOn(orcaPage)
    await expect.poll(() => shownSpace(orcaPage)).toBe(first)

    const overview = orcaPage.locator(`[data-forca-space-overview="${first}"]`)
    const tabs = overview.locator(`[data-forca-space-tabs="${first}"]`)
    await tabs.getByRole('button', { name: 'New space tab' }).click()
    const homeId =
      (await orcaPage
        .locator('[data-forca-space-folders] [data-forca-space-home]')
        .getAttribute('data-forca-space-home')) ?? ''
    expect(homeId).toBeTruthy()
    const pageTab = await orcaPage.evaluate(
      ({ homeId, url }) =>
        window.__store?.getState().createBrowserTab(homeId, url, {
          browserRuntimeEnvironmentId: null
        })?.id ?? '',
      { homeId, url: `${base}/space` }
    )
    const row = tabs.locator(`[data-forca-space-tab="${pageTab}"]`)
    const pane = orcaPage.locator(`[data-forca-space-side-pane="${first}"]`)
    const workspace = (name: string) =>
      overview
        .locator('[data-forca-space-folders] [data-forca-space-workspace]')
        .filter({ hasText: name })

    await row.click()
    await expect(pane).toBeVisible()
    await expect.poll(hits).toBe(1)

    // To the space's other workspace and back: the pane follows, the page stays loaded.
    await workspace('e2e-secondary').click()
    await expect.poll(() => activeWorktree(orcaPage)).not.toBe(main)
    await expect(pane).toBeVisible()
    await overview.locator(`[data-forca-space-workspace="${main}"]`).first().click()
    await expect.poll(() => activeWorktree(orcaPage)).toBe(main)

    // Pane closed, then opened again: still the same loaded page.
    await pane.getByRole('button', { name: 'Close the side pane' }).click()
    await expect(pane).toBeHidden()
    await workspace('e2e-secondary').click()
    await expect.poll(() => activeWorktree(orcaPage)).not.toBe(main)
    await row.click()
    await expect(pane).toBeVisible()
    await orcaPage.waitForTimeout(1500)
    expect(hits()).toBe(1)
    expect(await tickRate(orcaPage, ticks)).toBeGreaterThan(5)

    // Out of sight a while: paused, nothing on it runs. Shown again: it carries on, no reload.
    await pane.getByRole('button', { name: 'Close the side pane' }).click()
    await orcaPage.waitForTimeout(3000)
    expect(await tickRate(orcaPage, ticks)).toBe(0)
    await row.click()
    await expect(pane).toBeVisible()
    await expect.poll(() => tickRate(orcaPage, ticks)).toBeGreaterThan(5)
    expect(hits()).toBe(1)

    // Kept loaded: out of sight, it keeps running.
    await row.click({ button: 'right' })
    await orcaPage.getByRole('menuitem', { name: 'Keep loaded' }).click()
    await pane.getByRole('button', { name: 'Close the side pane' }).click()
    await orcaPage.waitForTimeout(3000)
    expect(await tickRate(orcaPage, ticks)).toBeGreaterThan(5)
    await row.click({ button: 'right' })
    await expect(orcaPage.getByRole('menuitem', { name: 'Stop keeping loaded' })).toBeVisible()
    await orcaPage.keyboard.press('Escape')
    expect(hits()).toBe(1)
  } finally {
    server.close()
  }
})
