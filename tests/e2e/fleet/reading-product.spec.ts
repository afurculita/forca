import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  makeShapeStub,
  openPage,
  pickInMenu,
  screenOffset,
  scrollPageTo,
  setUpShapes,
  shot,
  shotsLightDark,
  toTop
} from './reading-shapes-e2e-setup'
import { BROKEN_TITLE, PRODUCT_TITLE, serveShapePages } from './reading-shapes-pages'

// Forca fork only (fleet/plans/reading-mode.md, step 3): a product page reads as a card with the
// prices and their fine print, pros and cons, and one comparison table. A fake `claude` answers.

const { wrapperPath, prompts } = makeShapeStub()

test('a product page shows the card, one comparison table and no clutter', async ({ orcaPage }) => {
  const { server, base } = await serveShapePages()
  const button = orcaPage.locator('[data-reading-button]:visible')
  const view = orcaPage.locator('[data-reading-view]')
  try {
    await setUpShapes(orcaPage, wrapperPath)
    await openPage(orcaPage, `${base}/product`, PRODUCT_TITLE)
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await shot(orcaPage, 'product-site.png')

    // Open in the middle: the local view shows at once; the plan then lands without a jump.
    expect(await scrollPageTo(orcaPage, '/product', 'M4.')).toBeGreaterThan(500)
    await button.click()
    await expect(view).toBeVisible()
    await expect(view).toHaveAttribute('data-reading-shape', 'plain')
    const before = await screenOffset(view, 'M4.')
    expect(before).toBeGreaterThanOrEqual(0)
    expect(before).toBeLessThan(200)
    await expect(view).toHaveAttribute('data-reading-planned', '', { timeout: 30_000 })
    await expect(view).toHaveAttribute('data-reading-shape', 'product')
    const after = await screenOffset(view, 'M4.')
    expect(Math.abs(after - before)).toBeLessThanOrEqual(2)
    const [prompt = ''] = prompts()
    expect(prompt).toContain('- product:')
    expect(prompt).toMatch(/^b\d+ \| table \| \d+ \| Compare Aurora models Model Aurora X1/m)

    // The card: each price with its own fine print, and the key specs.
    const card = view.locator('[data-reading-glance]')
    await expect(card).toBeVisible()
    const prices = card.locator('[data-reading-price]')
    await expect(prices).toHaveCount(2)
    await expect(prices.nth(0).locator('[data-reading-price-value]')).toHaveText('Price: $249*')
    await expect(prices.nth(0).locator('[data-reading-price-note]')).toContainText(
      '* Price includes VAT'
    )
    await expect(prices.nth(1).locator('[data-reading-price-note]')).toContainText(
      '0% APR financing'
    )
    await expect(card.locator('[data-reading-specs]')).toContainText('Up to 40 hours of battery')
    // Pros and cons near the top, before the comparison table.
    const pros = view.locator('[data-reading-pros]')
    await expect(pros.locator('[data-reading-pros-group]')).toHaveCount(2)
    await expect(pros).toContainText('No wireless charging')

    // One comparison table, across the pane, with its first column kept in view.
    const compare = view.locator('[data-reading-compare]')
    await expect(compare).toHaveCount(1)
    await expect(compare.locator('thead th')).toHaveCount(6)
    await expect(compare.locator('tbody tr')).toHaveCount(8)
    const sticky = await compare
      .locator('tbody th')
      .first()
      .evaluate((cell) => getComputedStyle(cell).position)
    expect(sticky).toBe('sticky')
    const widths = await view.evaluate((root) => ({
      table: root.querySelector('[data-reading-compare]')?.getBoundingClientRect().width ?? 0,
      text: root.querySelector('p[data-reading-block]')?.getBoundingClientRect().width ?? 0
    }))
    expect(widths.table).toBeGreaterThan(widths.text + 40)
    const order = await view.evaluate((root) =>
      ['[data-reading-glance]', '[data-reading-pros]', '[data-reading-compare]'].map(
        (selector) => root.querySelector(selector)?.getBoundingClientRect().top ?? -1
      )
    )
    expect([...order].sort((a, b) => a - b)).toEqual(order)

    // The other spec table folds under its caption; "customers also bought" folds; clutter hides.
    const specs = view.locator('[data-reading-fold]', { hasText: 'Technical specifications' })
    await expect(specs).toHaveCount(1)
    await expect(specs.locator('table')).toBeHidden()
    await expect(
      view.locator('[data-reading-fold]', { hasText: 'Customers also bought' })
    ).toHaveCount(1)
    await expect(view).not.toContainText('Bestseller')
    await expect(view).not.toContainText('newsletter')
    await expect(view).not.toContainText('4.6 out of 5')
    // The fine print is with its price, not left at the bottom.
    await expect(
      view.locator('[data-reading-block]', { hasText: 'Price includes VAT' })
    ).toHaveCount(1)
    await shotsLightDark(orcaPage, view, 'product-top')
    await compare.scrollIntoViewIfNeeded()
    await shot(orcaPage, 'product-table.png')

    // "Show as" lists the new shapes and switches with the same blocks.
    await view.locator('[data-reading-look-button]').click()
    for (const shape of ['product', 'paper', 'news']) {
      await expect(orcaPage.locator(`[data-reading-look="shape-${shape}"]`)).toBeVisible()
    }
    await shot(orcaPage, 'product-show-as.png')
    await orcaPage.keyboard.press('Escape')
    await pickInMenu(orcaPage, view, 'shape-article')
    await expect(view).toHaveAttribute('data-reading-shape', 'article')
    await expect(view.locator('[data-reading-top]')).toHaveCount(0)
    await pickInMenu(orcaPage, view, 'shape-product')
    await expect(view.locator('[data-reading-compare]')).toHaveCount(1)
    expect(prompts()).toHaveLength(1)
    // A "Show as" pick is kept for the site until "Auto"; clear it so the next page shows its own.
    await pickInMenu(orcaPage, view, 'shape-auto')
    await orcaPage.keyboard.press('Escape')
    await expect(view).toHaveCount(0)

    // A failed agent leaves the local view; "Show as" product still arranges it from the blocks.
    await openPage(orcaPage, `${base}/broken-product`, BROKEN_TITLE)
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await button.click()
    await expect(view).toBeVisible()
    await expect.poll(() => prompts().length, { timeout: 15_000 }).toBe(2)
    await expect(orcaPage.locator('[data-reading-shaping]')).toHaveCount(0, { timeout: 15_000 })
    await expect(view).toHaveAttribute('data-reading-shape', 'plain')
    await expect(view).not.toHaveAttribute('data-reading-planned', '')
    await expect(view).toContainText('Bestseller')
    const text = ((await view.textContent()) ?? '').toLowerCase()
    expect(text).not.toContain('error')
    expect(text).not.toContain('retry')
    await pickInMenu(orcaPage, view, 'shape-product')
    await expect(view).toHaveAttribute('data-reading-shape', 'product')
    await expect(
      view.locator('[data-reading-compare] caption, [data-reading-compare-caption]')
    ).toHaveText('Compare Aurora models')
    await expect(view.locator('[data-reading-price]')).toHaveCount(2)
    await expect(view.locator('[data-reading-price]').first()).toContainText('Price includes VAT')
    await expect(view.locator('[data-reading-pros-group]')).toHaveCount(2)
    await toTop(view)
    await shot(orcaPage, 'product-local.png')
  } finally {
    server.close()
  }
})
