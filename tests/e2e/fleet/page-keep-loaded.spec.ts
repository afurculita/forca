import { createServer, type Server } from 'node:http'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { activeRepo, shownSpace, turnSpacesOn } from './spaces-e2e-helpers'

// Forca fork only (fleet/SEAMS.md, "Page freeze and Keep loaded"): a page stays loaded while you
// move between workspaces; out of sight a while it is paused and wakes as it was; a page kept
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

test('a page stays loaded, pauses out of sight, a kept one keeps running, and Reload wakes it', async ({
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
    const pageId = await orcaPage.evaluate(
      ({ main, url }) =>
        window.__store?.getState().createBrowserTab(main, url, {
          browserRuntimeEnvironmentId: null
        })?.id ?? '',
      { main, url: `${base}/space` }
    )
    const tabOf = (): Promise<string> =>
      orcaPage.evaluate(
        ({ main, pageId }) =>
          window.__store
            ?.getState()
            .unifiedTabsByWorktree[main]?.find((tab) => tab.entityId === pageId)?.id ?? '',
        { main, pageId }
      )
    await expect.poll(tabOf).not.toBe('')
    const row = overview.locator(`[data-forca-workspace-open-tab="${await tabOf()}"]`)
    const secondary = overview
      .locator('[data-forca-space-folders] [data-forca-space-workspace]')
      .filter({ hasText: 'e2e-secondary' })
    const away = async (): Promise<void> => {
      await secondary.click()
      await expect.poll(() => activeWorktree(orcaPage)).not.toBe(main)
    }
    const back = async (): Promise<void> => {
      await overview.locator(`[data-forca-space-workspace="${main}"]`).first().click()
      await expect.poll(() => activeWorktree(orcaPage)).toBe(main)
    }

    await row.click()
    await expect.poll(hits).toBe(1)

    // To the space's other workspace and straight back: the page stays loaded.
    await away()
    await back()
    await orcaPage.waitForTimeout(1500)
    expect(hits()).toBe(1)
    expect(await tickRate(orcaPage, ticks)).toBeGreaterThan(5)

    // Out of sight a while: paused, nothing on it runs. Shown again: it carries on, no reload.
    await away()
    await orcaPage.waitForTimeout(3000)
    expect(await tickRate(orcaPage, ticks)).toBe(0)
    await back()
    await expect.poll(() => tickRate(orcaPage, ticks)).toBeGreaterThan(5)
    expect(hits()).toBe(1)

    // Kept loaded: out of sight, it keeps running.
    await row.click({ button: 'right' })
    await orcaPage.getByRole('menuitem', { name: 'Keep loaded' }).click()
    await away()
    await orcaPage.waitForTimeout(3000)
    expect(await tickRate(orcaPage, ticks)).toBeGreaterThan(5)
    await back()
    await row.click({ button: 'right' })
    await orcaPage.getByRole('menuitem', { name: 'Stop keeping loaded' }).click()
    expect(hits()).toBe(1)

    // Reload in the row's menu loads the page again.
    await row.click({ button: 'right' })
    await orcaPage.getByRole('menuitem', { name: 'Reload' }).click()
    await expect.poll(hits).toBe(2)

    // A paused page wakes for a reload: out of sight a while, then reloaded.
    await away()
    await orcaPage.waitForTimeout(3000)
    expect(await tickRate(orcaPage, ticks)).toBe(0)
    await electronApp.evaluate(({ webContents }) => {
      webContents
        .getAllWebContents()
        .find((contents) => contents.getURL().endsWith('/space'))
        ?.reload()
    })
    await expect.poll(hits).toBe(3)
  } finally {
    server.close()
  }
})
