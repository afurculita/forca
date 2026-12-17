import { createServer } from 'node:http'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only: focus site rules (fleet/plans/focus-tools.md, step 2). A site added to the
// distracting list does not load during a session that blocks sites; the card offers "Back to
// work", or "Open for 5 min" after a reason and a short pause. A locked session takes that away.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const PAGE_TITLE = 'Distraction fixture'

const server = createServer((_request, response) => {
  response.setHeader('content-type', 'text/html')
  response.end(`<!doctype html><title>${PAGE_TITLE}</title><h1>Endless feed</h1>`)
})

test.beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
})
test.afterAll(() => server.close())

function port(): number {
  const address = server.address()
  return typeof address === 'object' && address ? address.port : 0
}

async function openTab(orca: Page, url: string): Promise<void> {
  await orca.evaluate((target) => {
    const state = window.__store!.getState()
    state.createBrowserTab(state.activeWorktreeId ?? '', target, {
      browserRuntimeEnvironmentId: null
    })
  }, url)
}

function pageLoaded(orca: Page, url: string): Promise<boolean> {
  return orca.evaluate(
    (target) =>
      Object.values(window.__store!.getState().browserPagesByWorkspace)
        .flat()
        .some((page) => page.url.startsWith(target) && page.title === 'Distraction fixture'),
    url
  )
}

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

async function addSite(orca: Page, site: string): Promise<void> {
  const popover = orca.locator('[data-forca-focus-popover]')
  await popover.locator('[data-forca-focus-open-sites]').click()
  await popover.locator('[data-forca-focus-site-input]').fill(site)
  await popover.locator('[data-forca-focus-site-add]').click()
  await expect(popover.locator(`[data-forca-focus-rule="${site}"]`)).toBeVisible()
  await popover.locator('[data-forca-focus-sites-back]').click()
}

test('focus: distracting sites wait until the focus time ends', async ({ orcaPage }) => {
  // The open-anyway pause is a real 15 seconds, on top of three page loads.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  const local = `http://localhost:${port()}/`

  await orcaPage.locator('[data-forca-focus-pill="idle"]').click()
  const popover = orcaPage.locator('[data-forca-focus-popover]')
  await addSite(orcaPage, 'localhost')
  await expect(popover.locator('[data-forca-focus-open-sites]')).toContainText('1')
  await popover.locator('[data-forca-focus-mood="deep"]').click()
  await expect(popover.locator('[data-forca-focus-block-sites]')).toHaveAttribute(
    'aria-checked',
    'true'
  )
  await popover.locator('[data-forca-focus-begin]').click()
  await expect(orcaPage.locator('[data-forca-focus-pill="focus"]')).toBeVisible()
  await orcaPage.keyboard.press('Escape')

  // The page never loads; the card covers the tab instead.
  await openTab(orcaPage, local)
  const card = orcaPage.locator('[data-forca-focus-blocked="focus"]')
  await expect(card).toBeVisible({ timeout: 20_000 })
  await expect(card).toContainText('localhost can wait')
  expect(await pageLoaded(orcaPage, local)).toBe(false)
  await shot(orcaPage, 'focus-sites-blocked.png')

  // Back to work: a tab opened straight onto the site has nothing to go back to, so it closes.
  await card.locator('[data-forca-focus-back]').click()
  await expect(card).toHaveCount(0)
  await expect
    .poll(() =>
      orcaPage.evaluate(
        (target) =>
          Object.values(window.__store!.getState().browserPagesByWorkspace)
            .flat()
            .some((page) => page.url.startsWith(target)),
        local
      )
    )
    .toBe(false)

  // Open for 5 min asks why and makes you wait a moment first.
  await openTab(orcaPage, local)
  await expect(card).toBeVisible({ timeout: 20_000 })
  await card.locator('[data-forca-focus-open-anyway]').click()
  const confirm = card.locator('[data-forca-focus-open-confirm]')
  await expect(card.locator('[data-forca-focus-pause-bar]')).toBeVisible()
  await card.locator('[data-forca-focus-reason]').fill('Checking a bug report')
  await expect(confirm).toBeDisabled()
  await shot(orcaPage, 'focus-sites-reason.png')
  await expect(confirm).toBeEnabled({ timeout: 20_000 })
  await confirm.click()
  await expect(card).toHaveCount(0)
  await expect.poll(() => pageLoaded(orcaPage, local), { timeout: 20_000 }).toBe(true)
  const reasons = await orcaPage.evaluate((): string[] => {
    const saved: { reasons?: Record<string, { reason: string }> } = JSON.parse(
      localStorage.getItem('forca.focusSites.v1') ?? '{}'
    )
    return Object.values(saved.reasons ?? {}).map((entry) => entry.reason)
  })
  expect(reasons).toEqual(['Checking a bug report'])

  // A locked session: no way around the card, and no End until the focus time is up.
  await orcaPage.locator('[data-forca-focus-pill="focus"]').click()
  await popover.locator('[data-forca-focus-end]').click()
  await expect(orcaPage.locator('[data-forca-focus-pill="idle"]')).toBeVisible()
  await orcaPage.locator('[data-forca-focus-pill="idle"]').click()
  await addSite(orcaPage, '127.0.0.1')
  await popover.locator('[data-forca-focus-lock]').click()
  await popover.locator('[data-forca-focus-begin]').click()
  await orcaPage.locator('[data-forca-focus-pill="focus"]').click()
  await expect(popover.locator('[data-forca-focus-locked]')).toBeVisible()
  await expect(popover.locator('[data-forca-focus-end]')).toHaveCount(0)
  await orcaPage.keyboard.press('Escape')

  await openTab(orcaPage, `http://127.0.0.1:${port()}/`)
  const lockedCard = orcaPage.locator('[data-forca-focus-blocked="focus"]')
  await expect(lockedCard).toBeVisible({ timeout: 20_000 })
  await expect(lockedCard.locator('[data-forca-focus-locked]')).toBeVisible()
  await expect(lockedCard.locator('[data-forca-focus-open-anyway]')).toHaveCount(0)
  await shot(orcaPage, 'focus-sites-locked.png')
})
