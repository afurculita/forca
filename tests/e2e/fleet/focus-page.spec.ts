import { createServer } from 'node:http'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only: the Focus page (fleet/plans/focus-tools.md, step 4). A session ended early is
// logged with its real length and drawn on the Time tab; "Park other tabs" closes the tabs not on
// screen and "Reopen all" brings them back; the new tab page shows the running session.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const FOCUS_KEY = 'forca.focus.v1'
const LOG_KEY = 'forca.focusLog.v1'

const server = createServer((request, response) => {
  const name = (request.url ?? '/').slice(1) || 'home'
  response.setHeader('content-type', 'text/html')
  response.end(`<!doctype html><title>Page ${name}</title><h1>${name}</h1>`)
})

test.beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
})
test.afterAll(() => server.close())

function base(): string {
  const address = server.address()
  return `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
}

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

/** Saves a store's value as another window would, so this one picks it up. */
async function saveAsOtherWindow(orca: Page, key: string, value: unknown): Promise<void> {
  await orca.evaluate(
    ({ key, raw }) => {
      localStorage.setItem(key, raw)
      window.dispatchEvent(
        new StorageEvent('storage', { key, newValue: raw, storageArea: localStorage })
      )
    },
    { key, raw: JSON.stringify(value) }
  )
}

type Saved = Record<string, unknown> & { session?: { startedAt: number } }

function readSaved(orca: Page, key: string): Promise<Saved> {
  return orca.evaluate((name) => JSON.parse(localStorage.getItem(name) ?? '{}'), key)
}

function today(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${String(now.getDate()).padStart(2, '0')}`
}

function browserTitles(orca: Page): Promise<string[]> {
  return orca.evaluate(() =>
    Object.values(window.__store!.getState().browserPagesByWorkspace)
      .flat()
      .map((page) => page.title)
      .sort()
  )
}

async function openTab(orca: Page, url: string): Promise<void> {
  await orca.evaluate((target) => {
    const state = window.__store!.getState()
    state.createBrowserTab(state.activeWorktreeId ?? '', target, { activate: true })
  }, url)
}

test('focus page: the day, parked tabs and the new tab line', async ({ orcaPage }) => {
  // Builds and starts the app, then loads four small pages.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)

  // Three pages; the last one is on screen, so two can be parked.
  for (const name of ['one', 'two', 'three']) {
    await openTab(orcaPage, `${base()}/${name}`)
  }
  await expect
    .poll(() => browserTitles(orcaPage), { timeout: 20_000 })
    .toEqual(['Page one', 'Page three', 'Page two'])

  const pill = orcaPage.locator('[data-forca-focus-pill]')
  const popover = orcaPage.locator('[data-forca-focus-popover]')
  await pill.click()
  await popover.locator('[data-forca-focus-mood="deep"]').click()
  await popover.locator('[data-forca-focus-task]').fill('Ship the Focus page')
  const park = popover.locator('[data-forca-focus-park]')
  await expect(popover).toContainText('Park tabs not on screen (2)')
  await park.click()
  await popover.locator('[data-forca-focus-begin]').click()
  await expect(orcaPage.locator('[data-forca-focus-pill="focus"]')).toBeVisible()
  await expect.poll(() => browserTitles(orcaPage)).toEqual(['Page three'])

  // The new tab page shows the session.
  await openTab(orcaPage, 'about:blank')
  const line = orcaPage.locator('[data-forca-focus-newtab="focus"]:visible')
  await expect(line).toContainText('Deep work: Ship the Focus page')
  await shot(orcaPage, 'focus-newtab.png')

  // Ended early, 20 minutes in: the log keeps 20 minutes, not 50.
  const focus = await readSaved(orcaPage, FOCUS_KEY)
  const running = focus.session
  if (!running) {
    throw new Error('no running session saved')
  }
  await saveAsOtherWindow(orcaPage, FOCUS_KEY, {
    ...focus,
    session: { ...running, startedAt: running.startedAt - 20 * 60_000 }
  })
  // The new tab's address bar can take focus just after a click and close the popover; open it again.
  await expect(async () => {
    if (!(await popover.isVisible())) {
      await pill.click()
    }
    await expect(popover.locator('[data-forca-focus-end]')).toBeVisible({ timeout: 2_000 })
  }).toPass()
  await popover.locator('[data-forca-focus-end]').click()
  await expect
    .poll(() =>
      orcaPage.evaluate((key): number[] => {
        const saved: { sessions?: Record<string, { focusMs: number }> } = JSON.parse(
          localStorage.getItem(key) ?? '{}'
        )
        return Object.values(saved.sessions ?? {}).map((entry) =>
          Math.round(entry.focusMs / 60_000)
        )
      }, LOG_KEY)
    )
    .toEqual([20])

  // Time on two sites, as the meter would have counted it.
  const log = await readSaved(orcaPage, LOG_KEY)
  await saveAsOtherWindow(orcaPage, LOG_KEY, {
    ...log,
    siteTime: { [today()]: { '127.0.0.1': 1500, 'github.com': 3900 } }
  })

  // The Focus page: Now shows today and the parked tabs.
  await pill.click()
  await popover.locator('[data-forca-focus-open-page]').click()
  const page = orcaPage.locator('[data-forca-focus-page]')
  await expect(page).toHaveAttribute('data-forca-focus-page', 'now')
  // Just after midnight only the part of the session since midnight counts as today.
  const midnight = new Date()
  midnight.setHours(0, 0, 0, 0)
  const justAfterMidnight = Date.now() - midnight.getTime() < 25 * 60_000
  await expect(page.locator('[data-forca-focus-today]')).toContainText(
    justAfterMidnight ? /\d+m/ : '20m'
  )
  const parked = page.locator('[data-forca-focus-parked="2"]')
  await expect(parked).toContainText('Page one')
  await expect(parked).toContainText('Page two')
  await shot(orcaPage, 'focus-page-now.png')

  // Time: the ribbon by mood and time per site, most first.
  await page.locator('[data-forca-focus-page-tab="time"]').click()
  await expect(page.locator('[data-forca-focus-segment="deep"]')).toHaveCount(1)
  await expect(page.locator('[data-forca-focus-site-time]').first()).toContainText('github.com')
  await expect(page.locator('[data-forca-focus-site-time="github.com"]')).toContainText('1h 05m')
  await shot(orcaPage, 'focus-page-time.png')

  // Rules: the same distracting sites and calm pages lists as the popover.
  await page.locator('[data-forca-focus-page-tab="rules"]').click()
  await expect(page.locator('[data-forca-focus-sites]')).toBeVisible()
  await expect(page.locator('[data-forca-calm-panel]')).toBeVisible()
  await shot(orcaPage, 'focus-page-rules.png')

  // Reopen all brings the parked tabs back.
  await page.locator('[data-forca-focus-page-tab="now"]').click()
  await page.locator('[data-forca-focus-reopen]').click()
  await expect(page.locator('[data-forca-focus-parked]')).toHaveCount(0)
  await expect
    .poll(() => browserTitles(orcaPage), { timeout: 20_000 })
    .toEqual(expect.arrayContaining(['Page one', 'Page two', 'Page three']))
})

test('focus page: the app rail has a Focus button that opens it', async ({ orcaPage }) => {
  await waitForSessionReady(orcaPage)
  await orcaPage.evaluate(async () => {
    await window.__store!.getState().updateSettings({ experimentalAppRail: true })
  })
  const button = orcaPage.locator('[data-app-rail-item="focus"]')
  await expect(button).toBeVisible()
  await button.click()
  await expect(orcaPage.locator('[data-forca-focus-page="now"]')).toBeVisible()
  // The page is a window over the app: the view under it stays where it was.
  expect(await orcaPage.evaluate(() => window.__store!.getState().activeView)).not.toBe('focus')
})
