import path from 'node:path'
import { expect, type ElectronApplication, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (FOR-430, fleet/plans/forca-urls.md "Pages as tabs"): a forca:// link to Tasks,
// Memory, Focus, Links, Skills, Automations or Plugins opens the page as one tab in the workspace
// on screen. The address follows where the person is inside the page, a hidden tab's page is not
// mounted, and the page's own close closes the tab.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

/** The way `orca go` and other apps hand Forca a link. */
async function go(app: ElectronApplication, url: string): Promise<void> {
  await app.evaluate(({ BrowserWindow }, target) => {
    const win = BrowserWindow.getAllWindows().find((entry) => !entry.isDestroyed())
    win?.webContents.send('fleet:forcaUrl:open', target)
  }, url)
}

function pageTabs(orca: Page): Promise<string[]> {
  return orca.evaluate(() => {
    const state = window.__store!.getState()
    return (state.browserTabsByWorktree[state.activeWorktreeId ?? ''] ?? [])
      .map((tab) => tab.url)
      .filter((url) => url.startsWith('forca://'))
  })
}

test('Forca pages open as one tab each, with addresses that follow them', async ({
  orcaPage,
  electronApp
}) => {
  // Builds and starts the app, then opens five pages through links.
  test.setTimeout(150_000)
  await waitForSessionReady(orcaPage)

  // Links opens as a tab, not full window; a second link goes to the same tab.
  await go(electronApp, 'forca://links')
  const links = orcaPage.locator('[data-forca-page-tab="links"]')
  await expect(links.getByRole('heading', { name: 'Links', exact: true })).toBeVisible({
    timeout: 20_000
  })
  expect(await orcaPage.evaluate(() => window.__store!.getState().activeView)).toBe('terminal')
  await go(electronApp, 'forca://links')
  await expect.poll(() => pageTabs(orcaPage)).toEqual(['forca://links'])

  // Focus at a tab; picking another tab moves the address.
  await go(electronApp, 'forca://focus/rules')
  const focus = orcaPage.locator('[data-forca-page-tab="focus"]')
  await expect(focus.locator('[data-forca-focus-page="rules"]')).toBeVisible({ timeout: 20_000 })
  await focus.locator('[data-forca-focus-page-tab="time"]').click()
  await expect(focus.locator('[data-forca-focus-page="time"]')).toBeVisible()
  await expect.poll(() => pageTabs(orcaPage)).toEqual(['forca://links', 'forca://focus/time'])
  const addressBar = orcaPage.getByRole('combobox', { name: 'Search or enter URL' }).last()
  await expect(addressBar).toHaveValue('forca://focus/time')
  // No Focus window opened over the app.
  expect(await orcaPage.locator('[role="dialog"][data-forca-focus-page]').count()).toBe(0)

  // Tasks and Memory open as tabs too.
  await go(electronApp, 'forca://tasks')
  const tasks = orcaPage.locator('[data-forca-page-tab="tasks"]')
  await expect(tasks.locator('main, [role="main"], div').first()).toBeVisible({ timeout: 20_000 })
  await expect.poll(() => tasks.evaluate((element) => element.childElementCount)).toBeGreaterThan(0)
  await shot(orcaPage, 'tasks-tab.png')
  await go(electronApp, 'forca://memory')
  const memory = orcaPage.locator('[data-forca-page-tab="memory"]')
  await expect(memory.getByRole('heading', { name: 'Memory', exact: true })).toBeVisible({
    timeout: 20_000
  })
  await expect.poll(async () => (await pageTabs(orcaPage)).length).toBe(4)

  // A tab out of view holds no page: its Escape handlers can't act from behind.
  await expect.poll(() => tasks.evaluate((element) => element.childElementCount)).toBe(0)

  // Skills: the page's own close closes the tab.
  await go(electronApp, 'forca://skills')
  const skills = orcaPage.locator('[data-forca-page-tab="skills"]')
  await expect(skills.getByRole('heading', { name: 'Skills', exact: true })).toBeVisible({
    timeout: 20_000
  })
  await shot(orcaPage, 'skills-tab.png')
  await skills
    .getByRole('button', { name: /^Close/ })
    .first()
    .click()
  await expect.poll(async () => (await pageTabs(orcaPage)).includes('forca://skills')).toBe(false)

  // Back to Links: its close closes its tab and leaves the others.
  await go(electronApp, 'forca://links')
  await expect(links.getByRole('heading', { name: 'Links', exact: true })).toBeVisible()
  await links
    .getByRole('button', { name: /^Close/ })
    .first()
    .click()
  await expect
    .poll(() => pageTabs(orcaPage))
    .toEqual(['forca://focus/time', 'forca://tasks', expect.stringMatching(/^forca:\/\/memory/)])
})
