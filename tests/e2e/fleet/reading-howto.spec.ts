import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  makeShapeStub,
  openPage,
  setUpShapes,
  shot,
  shotsLightDark
} from './reading-shapes-e2e-setup'
import { HOWTO_TITLE, serveShapePages } from './reading-shapes-pages'

// Forca fork only (fleet/plans/reading-mode.md, step 4): a recipe reads as a how-to, with what you
// need lifted to the top and the steps as a checklist. A fake `claude` answers by the page title.

const { wrapperPath, prompts } = makeShapeStub()

test('a how-to lifts what you need and turns the steps into a checklist', async ({ orcaPage }) => {
  test.setTimeout(120_000)
  const { server, base } = await serveShapePages()
  const button = orcaPage.locator('[data-reading-button]:visible')
  const view = orcaPage.locator('[data-reading-view]')
  try {
    await setUpShapes(orcaPage, wrapperPath)
    await openPage(orcaPage, `${base}/howto`, HOWTO_TITLE)
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await button.click()
    await expect(view.locator('h1')).toHaveText(HOWTO_TITLE)
    await expect(view).toHaveAttribute('data-reading-planned', '', { timeout: 30_000 })
    await expect(view).toHaveAttribute('data-reading-shape', 'howto')
    expect(prompts()).toHaveLength(1)

    // What you need sits at the top, once, under "You need".
    const lifted = view.locator('[data-reading-lifted]')
    await expect(lifted).toContainText('You need')
    await expect(lifted).toContainText('500 g bread flour')
    await expect(view.locator('li', { hasText: '500 g bread flour' })).toHaveCount(1)

    // The four steps are a checklist; ticking one marks it done.
    const checks = view.locator('[data-reading-check]')
    await expect(checks).toHaveCount(4)
    await expect(checks.first()).toContainText('Step 1: Stir the yeast')
    await checks.first().getByRole('checkbox').click()
    await expect(view.locator('[data-reading-done]')).toHaveCount(1)
    await expect(checks.nth(1).getByRole('checkbox')).toHaveAttribute('aria-checked', 'false')

    // Page clutter the agent marked is gone.
    await expect(view).not.toContainText('Pin this recipe')

    await shotsLightDark(orcaPage, view, 'howto')
    await checks.first().scrollIntoViewIfNeeded()
    await shot(orcaPage, 'howto-checklist.png')
  } finally {
    server.close()
  }
})
