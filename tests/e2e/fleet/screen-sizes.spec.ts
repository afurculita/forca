import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { listen, openTab, runIn } from './tab-network-pages'

// Forca fork only (LOCAL-278): "Screen sizes side by side" opens the page at phone, tablet and
// laptop widths in splits, on the same session; they scroll together and reload together.

/**
 * Opens the screen sizes menu from the pane showing `width`. A narrow pane folds its token into the
 * dev pill's `+N` (fleet/plans/dev-pill.md step 5); then the menu is in that fold.
 */
async function openSizesMenu(page: Page, width: string): Promise<void> {
  const chip = page.locator(`[data-forca-screen-sizes-chip="${width}"]:visible`)
  if ((await chip.count()) > 0) {
    await chip.click()
    return
  }
  const folds = page.locator('[data-forca-pill-more]:visible')
  const count = await folds.count()
  for (let index = 0; index < count; index += 1) {
    await folds.nth(index).click()
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    const folded = menu.locator(`[data-forca-screen-sizes-chip="${width}"]`)
    if ((await folded.count()) > 0) {
      await folded.hover()
      return
    }
    await page.keyboard.press('Escape')
  }
  throw new Error(`No screen sizes token for ${width}`)
}

/** Runs `code` in every page at `url`, the oldest first. */
function runInAll(electronApp: ElectronApplication, url: string, code: string): Promise<unknown[]> {
  return electronApp.evaluate(
    async ({ webContents }, args) => {
      const guests = webContents
        .getAllWebContents()
        .filter((contents) => contents.getType() === 'webview' && contents.getURL() === args.url)
        .sort((a, b) => a.id - b.id)
      return Promise.all(guests.map((guest) => guest.executeJavaScript(args.code, true)))
    },
    { url, code }
  )
}

test('screen sizes: one page at three widths, same session, scrolling and reloading together', async ({
  orcaPage,
  electronApp
}) => {
  // Why: four pages load, then all reload once.
  test.setTimeout(120_000)
  const site = await listen((_request, response) => {
    response
      .writeHead(200, { 'content-type': 'text/html' })
      .end(
        '<!doctype html><meta name="viewport" content="width=device-width"><title>Sizes</title><div style="height:4000px">tall</div>'
      )
  })
  const url = `http://127.0.0.1:${site.port}/sizes`
  const widths = async (): Promise<unknown[]> =>
    (await runInAll(electronApp, url, 'innerWidth').catch(() => [])).slice(1).sort()
  try {
    await waitForSessionReady(orcaPage)
    expect(await openTab(orcaPage, url)).not.toBe('')
    await expect
      .poll(() => runIn(electronApp, url, 'document.readyState').catch(() => null), {
        timeout: 30_000
      })
      .toBe('complete')
    await runIn(electronApp, url, "document.cookie = 'who=me; path=/'")

    await orcaPage.getByRole('button', { name: 'Browser menu' }).locator('visible=true').click()
    await orcaPage.locator('[data-forca-screen-sizes-item]:visible').click()
    await expect.poll(widths, { timeout: 30_000 }).toEqual([1440, 375, 768])
    // Each pane's dev pill names its width; a narrow pane folds it into `+N` (dev-pill.md step 5).
    const sized = orcaPage
      .locator('[data-forca-dev-pill]:visible')
      .filter({ has: orcaPage.locator('[data-forca-screen-sizes-chip], [data-forca-pill-more]') })
    await expect(sized).toHaveCount(4)
    // The four panes share the width evenly.
    await expect
      .poll(() =>
        orcaPage.evaluate(() => {
          const state = window.__store?.getState()
          const ratios: number[] = []
          let node = state?.layoutByWorktree[state?.activeWorktreeId ?? '']
          while (node?.type === 'split') {
            ratios.push(Math.round((node.ratio ?? 0.5) * 100))
            node = node.first
          }
          return ratios.join(',')
        })
      )
      .toBe('75,67,50')
    // Same session: every size sees the cookie the page set.
    expect(await runInAll(electronApp, url, 'document.cookie')).toEqual(Array(4).fill('who=me'))

    // Scrolling the page to the bottom takes the sizes there too.
    await expect
      .poll(async () => {
        await runIn(electronApp, url, 'scrollTo(0, 1e6), scrollY')
        const shares = await runInAll(
          electronApp,
          url,
          'scrollY / (document.documentElement.scrollHeight - innerHeight)'
        )
        return shares.slice(1).every((share) => typeof share === 'number' && share > 0.95)
      })
      .toBe(true)

    // Reload all: every page loads again.
    await runInAll(electronApp, url, 'window.__before = 1')
    await openSizesMenu(orcaPage, '375')
    await orcaPage.locator('[data-forca-screen-sizes-reload]:visible').click()
    await expect
      .poll(async () => (await runInAll(electronApp, url, 'window.__before ?? 0')).join(','), {
        timeout: 30_000
      })
      .toBe('0,0,0,0')

    // Close the sizes: only the page stays.
    await openSizesMenu(orcaPage, 'source')
    await orcaPage.locator('[data-forca-screen-sizes-close]:visible').click()
    await expect.poll(async () => (await runInAll(electronApp, url, '1')).length).toBe(1)
  } finally {
    site.server.close()
  }
})
