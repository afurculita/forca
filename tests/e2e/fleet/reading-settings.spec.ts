import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { makeShapeStub, openPage, pickInMenu, setUpShapes, shot } from './reading-shapes-e2e-setup'
import { PAPER_TITLE, serveShapePages } from './reading-shapes-pages'

// Forca fork only (fleet/plans/reading-mode.md, step 4): Settings › Browser › Reading view. The AI
// layout switch stops the model call, the reading view switch hides the 📖 and closes open views,
// and the remembered sites list shows and forgets what the view keeps per site.

const { wrapperPath, prompts } = makeShapeStub()
const SITES_KEY = 'forca.reading.sites.v1'
const HOST = '127.0.0.1'

async function openBrowserSettings(orca: Page): Promise<void> {
  await orca.evaluate(() => {
    const state = window.__store!.getState()
    state.openSettingsTarget({ pane: 'browser', repoId: null })
    state.openSettingsPage()
  })
  await expect(orca.locator('#reading-enabled')).toBeVisible({ timeout: 10_000 })
  await orca.locator('#reading-sites').scrollIntoViewIfNeeded()
}

async function closeSettings(orca: Page): Promise<void> {
  await orca.evaluate(() => window.__store!.getState().closeSettingsPage())
}

function storedSites(orca: Page): Promise<Record<string, unknown>> {
  return orca.evaluate(
    (key) => JSON.parse(window.localStorage.getItem(key) ?? '{}') as Record<string, unknown>,
    SITES_KEY
  )
}

test('the reading view settings turn it and its AI layout off, and forget sites', async ({
  orcaPage
}) => {
  test.setTimeout(180_000)
  const { server, base } = await serveShapePages()
  const button = orcaPage.locator('[data-reading-button]:visible')
  const view = orcaPage.locator('[data-reading-view]')
  const enabledSwitch = orcaPage.locator('#reading-enabled').getByRole('switch')
  const shapingSwitch = orcaPage.locator('#reading-shaping').getByRole('switch')
  const siteRow = orcaPage.locator(`[data-reading-site-row="${HOST}"]`)
  try {
    await setUpShapes(orcaPage, wrapperPath)
    await openPage(orcaPage, `${base}/paper`, PAPER_TITLE)
    await expect(button).toHaveCount(1, { timeout: 10_000 })

    // Both switches start on, and no site is kept yet.
    await openBrowserSettings(orcaPage)
    await expect(enabledSwitch).toHaveAttribute('aria-checked', 'true')
    await expect(shapingSwitch).toHaveAttribute('aria-checked', 'true')
    await expect(orcaPage.locator('[data-reading-sites-empty]')).toBeVisible()

    // AI layout off: the view opens from the page's own text and nothing goes to the model.
    await shapingSwitch.click()
    await expect(shapingSwitch).toHaveAttribute('aria-checked', 'false')
    await closeSettings(orcaPage)
    await button.click()
    await expect(view.locator('h1')).toHaveText(PAPER_TITLE)
    await orcaPage.waitForTimeout(3500)
    expect(prompts()).toHaveLength(0)
    await expect(view).not.toHaveAttribute('data-reading-planned', '')
    await expect(orcaPage.locator('[data-reading-shaping]')).toHaveCount(0)

    // A "Show as" pick keeps the site; Settings lists it.
    await pickInMenu(orcaPage, view, 'shape-paper')
    await expect(view).toHaveAttribute('data-reading-shape', 'paper')
    await openBrowserSettings(orcaPage)
    await expect(siteRow).toContainText(HOST)
    await expect(siteRow).toContainText('Shown as Paper')
    await shot(orcaPage, 'reading-settings-light.png')
    await orcaPage.evaluate(() => window.__store!.getState().updateSettings({ theme: 'dark' }))
    await shot(orcaPage, 'reading-settings-dark.png')
    await orcaPage.evaluate(() => window.__store!.getState().updateSettings({ theme: 'light' }))

    // The row picks how the site shows, like "Aa" in the address bar (LOCAL-342).
    const mode = (value: string) =>
      siteRow.locator(`[data-reading-look="site-mode-${HOST}-${value}"]`)
    await expect(mode('original')).toHaveAttribute('aria-pressed', 'true')
    await mode('theme').click()
    await expect(mode('theme')).toHaveAttribute('aria-pressed', 'true')
    expect((await storedSites(orcaPage))[HOST]).toMatchObject({ auto: false, theme: true })
    await mode('reader').click()
    await expect(mode('reader')).toHaveAttribute('aria-pressed', 'true')
    expect((await storedSites(orcaPage))[HOST]).toMatchObject({ auto: true, theme: false })

    // Forget drops it, here and in storage.
    await orcaPage.locator(`[data-reading-site-forget="${HOST}"]`).click()
    await expect(siteRow).toHaveCount(0)
    await expect(orcaPage.locator('[data-reading-sites-empty]')).toBeVisible()
    expect(await storedSites(orcaPage)).toEqual({})

    // Reading view off: the open view closes, the 📖 goes, and ⌥R reaches the page.
    await enabledSwitch.click()
    await expect(enabledSwitch).toHaveAttribute('aria-checked', 'false')
    await expect(shapingSwitch).toBeDisabled()
    await closeSettings(orcaPage)
    await expect(view).toHaveCount(0)
    await expect(button).toHaveCount(0)
    await orcaPage.keyboard.press('Alt+R')
    await orcaPage.waitForTimeout(500)
    await expect(view).toHaveCount(0)

    // Both back on: the 📖 returns and the agent arranges the page again.
    await openBrowserSettings(orcaPage)
    await enabledSwitch.click()
    await shapingSwitch.click()
    await expect(shapingSwitch).toHaveAttribute('aria-checked', 'true')
    await closeSettings(orcaPage)
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await button.click()
    await expect(view).toHaveAttribute('data-reading-planned', '', { timeout: 30_000 })
    await expect(view).toHaveAttribute('data-reading-shape', 'paper')
    expect(prompts()).toHaveLength(1)
  } finally {
    server.close()
  }
})
