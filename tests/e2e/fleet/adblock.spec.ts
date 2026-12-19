import { createServer } from 'node:http'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

// Forca fork only (fleet/plans/adblock.md, steps 1 to 6): Brave's engine blocks with a list this
// test serves, hides elements, runs a page script before the page's own, and the shield and
// Settings turn it off for a site. Nothing leaves this computer.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
// The app reads the catalog address at launch, so the port is fixed before it starts.
const PORT = 47_000 + (process.pid % 1000)
const BASE = `http://localhost:${PORT}`

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
)

const LIST = [
  '||adserver.invalid^',
  '/banner-ad.',
  'localhost##.sponsored-box',
  '##.generic-ad-slot',
  'localhost##+js(forca-test, hello)',
  // uBlock's procedural rules (LOCAL-338).
  'localhost##div.promo:has-text(Sponsored)',
  'localhost##span.ad-label:upward(.card)',
  'localhost##.overlay:remove()',
  'localhost##.dim:style(opacity: 0.25 !important)',
  'localhost##:xpath(//section[@data-ad])'
].join('\n')

const CATALOG = [
  {
    uuid: 'default',
    title: 'Test default list',
    hidden: true,
    default_enabled: true,
    first_party_protections: true,
    permission_mask: 1,
    sources: [{ url: `${BASE}/list.txt` }]
  },
  {
    // AdGuard's URL tracking list in Brave's catalog; the Remove tracking from links switch runs it.
    uuid: 'E2FA7D98-0BD5-493E-8AF4-950604ADE9CB',
    title: 'Tracking URL blocker',
    sources: [{ url: `${BASE}/track.txt` }]
  }
]

const RESOURCES = [
  {
    name: 'forca-test.js',
    aliases: [],
    kind: { mime: 'application/javascript' },
    content: Buffer.from("window.__forcaScriptlet = '{{1}}';").toString('base64')
  }
]

const PAGE = `<!doctype html><title>Ad fixture</title>
<script>window.__seenEarly = window.__forcaScriptlet || 'missing'</script>
<script src="http://adserver.invalid/ad.js"></script>
<img id="own" src="/banner-ad.png">
<div class="sponsored-box">Sponsored</div>
<div id="story">The story</div>
<aside class="newsletter-box"><p id="pitch">Subscribe to our letter</p></aside>
<div class="promo" id="promo1">Sponsored pick</div>
<div class="promo" id="promo2">Our pick</div>
<div class="card" id="card1"><p><span class="ad-label">Ad</span></p></div>
<div class="overlay" id="overlay">Sign up!</div>
<div class="dim" id="dim">Dimmed</div>
<section data-ad="1" id="xp">Placed ad</section>
<script>setTimeout(() => {
  const slot = document.createElement('div')
  slot.className = 'generic-ad-slot'
  slot.textContent = 'Ad slot'
  document.body.append(slot)
  const late = document.createElement('div')
  late.className = 'promo'
  late.id = 'promo3'
  late.textContent = 'Sponsored, added late'
  document.body.append(late)
}, 300)</script>`

const server = createServer((request, response) => {
  const url = request.url ?? '/'
  if (url === '/catalog.json') {
    response.setHeader('content-type', 'application/json')
    response.end(JSON.stringify(CATALOG))
  } else if (url === '/resources.json') {
    response.setHeader('content-type', 'application/json')
    response.end(JSON.stringify(RESOURCES))
  } else if (url === '/list.txt') {
    response.end(LIST)
  } else if (url === '/track.txt') {
    response.end('$removeparam=utm_source\n$removeparam=fbclid')
  } else if (url.startsWith('/banner-ad.png')) {
    response.setHeader('content-type', 'image/png')
    response.end(PNG)
  } else {
    response.setHeader('content-type', 'text/html')
    response.end(PAGE)
  }
})
server.listen(PORT, '127.0.0.1')

test.use({
  launchEnv: {
    FORCA_ADBLOCK_CATALOG_URL: `${BASE}/catalog.json`,
    FORCA_ADBLOCK_RESOURCES_URL: `${BASE}/resources.json`
  }
})
test.afterAll(() => server.close())

async function openPage(orca: Page, url: string): Promise<void> {
  await orca.evaluate((target) => {
    const state = window.__store!.getState()
    state.createBrowserTab(state.activeWorktreeId ?? '', target, {
      browserRuntimeEnvironmentId: null
    })
  }, url)
  await expect
    .poll(
      () =>
        orca.evaluate(() =>
          Object.values(window.__store!.getState().browserPagesByWorkspace)
            .flat()
            .some((page) => page.title === 'Ad fixture' && !page.loading)
        ),
      { timeout: 20_000, message: 'the fixture page did not load' }
    )
    .toBe(true)
}

function inPage(orca: Page, script: string): Promise<unknown> {
  return orca.evaluate(async (code): Promise<unknown> => {
    const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
      (candidate) => {
        try {
          return candidate.getURL().includes('/page')
        } catch {
          return false
        }
      }
    )
    if (!webview) {
      throw new Error('no fixture page')
    }
    return webview.executeJavaScript(code, true)
  }, script)
}

const hidden = (selector: string): string =>
  `(() => { const el = document.querySelector(${JSON.stringify(selector)}); return el ? getComputedStyle(el).display === 'none' : null })()`

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

test('blocks, hides and runs page scripts, and the shield turns it off for a site', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  // The lists download and build at start; wait until the engine is in.
  await expect
    .poll(
      () => orcaPage.evaluate(async () => (await window.api.fleet!.adblock.state()).ruleCount),
      { timeout: 30_000, message: 'the engine was not built' }
    )
    .toBeGreaterThan(0)

  await openPage(orcaPage, `${BASE}/page`)
  const shield = orcaPage.locator('[data-adblock-shield]:visible')
  await expect(shield).toHaveAttribute('data-adblock-shield', 'on')
  // The ad server is blocked (main counts it); the site's own banner is spared at Standard.
  await expect
    .poll(
      () =>
        orcaPage.evaluate(async () => {
          const ids = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).map(
            (webview) => webview.getWebContentsId()
          )
          const counts = await window.api.fleet!.adblock.counts(ids)
          return Math.max(0, ...Object.values(counts))
        }),
      { timeout: 10_000, message: 'main counted no blocked request' }
    )
    .toBe(1)
  await expect(orcaPage.locator('[data-adblock-count]:visible')).toHaveAttribute(
    'data-adblock-count',
    '1',
    { timeout: 10_000 }
  )
  expect(await inPage(orcaPage, `document.getElementById('own').naturalWidth`)).toBe(1)
  // The page script ran before the page's first script.
  expect(await inPage(orcaPage, 'window.__seenEarly')).toBe('hello')
  expect(await inPage(orcaPage, hidden('.sponsored-box'))).toBe(true)
  expect(await inPage(orcaPage, hidden('#story'))).toBe(false)
  // An element the page adds later is hidden by the generic rule.
  await expect.poll(() => inPage(orcaPage, hidden('.generic-ad-slot'))).toBe(true)

  await shield.click()
  const panel = orcaPage.locator('[data-adblock-panel]')
  await expect(panel).toContainText('1 blocked on this page')
  await shot(orcaPage, 'adblock-shield.png')

  // Off for the site: the page reloads with everything shown.
  await panel.locator('[data-adblock-site-switch]').click()
  await expect(shield).toHaveAttribute('data-adblock-shield', 'off', { timeout: 10_000 })
  await expect.poll(() => inPage(orcaPage, hidden('.sponsored-box'))).toBe(false)
  expect(await inPage(orcaPage, 'window.__seenEarly')).toBe('missing')
  await orcaPage.keyboard.press('Escape')

  // Settings lists the site; Block again and Aggressive (the site's own banner goes too).
  await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    state.openSettingsTarget({ pane: 'browser', repoId: null, sectionId: 'adblock' })
    state.openSettingsPage()
  })
  const row = orcaPage.locator('[data-adblock-site-row="localhost"]')
  await expect(row).toBeVisible({ timeout: 10_000 })
  await shot(orcaPage, 'adblock-settings.png')
  await orcaPage.locator('[data-adblock-block-again="localhost"]').click()
  await expect(row).toHaveCount(0)
  await orcaPage.locator('[data-adblock-level-option="aggressive"]').click()
  await expect(orcaPage.locator('[data-adblock-level]')).toHaveAttribute(
    'data-adblock-level',
    'aggressive'
  )
  // Settings opens as a tab (FOR-429); Back to app closes it and shows the page again.
  await orcaPage
    .locator('[data-forca-page-tab="settings"]')
    .getByRole('button', { name: /Back to app/ })
    .first()
    .click()

  await inPage(orcaPage, 'location.reload()')
  await expect
    .poll(() => inPage(orcaPage, `document.getElementById('own')?.naturalWidth ?? -1`), {
      timeout: 10_000
    })
    .toBe(0)
  await expect(shield).toHaveAttribute('data-adblock-shield', 'on')
  await expect(orcaPage.locator('[data-adblock-count]:visible')).toHaveAttribute(
    'data-adblock-count',
    '2',
    { timeout: 10_000 }
  )
})

/** Waits until the engine is built and not rebuilding. */
async function engineReady(orca: Page): Promise<void> {
  await expect
    .poll(
      () =>
        orca.evaluate(async () => {
          const state = await window.api.fleet!.adblock.state()
          return state.ruleCount > 0 && !state.updating
        }),
      { timeout: 30_000, message: 'the engine was not built' }
    )
    .toBe(true)
}

/** Moves to and clicks the middle of an element, as the picker sees a real pointer. */
const pointAt = (selector: string, type: 'mousemove' | 'click'): string => `(() => {
  const rect = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height / 2
  document.elementFromPoint(x, y).dispatchEvent(
    new MouseEvent(${JSON.stringify(type)}, { bubbles: true, cancelable: true, clientX: x, clientY: y })
  )
})()`

const pressKey = (key: string): string =>
  `document.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, bubbles: true, cancelable: true }))`

test('Block an element hides what you pick, now and later, until Show again', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  await engineReady(orcaPage)
  await openPage(orcaPage, `${BASE}/page`)

  await orcaPage.locator('[data-adblock-shield]:visible').click()
  await orcaPage.locator('[data-adblock-pick]').click()
  await expect
    .poll(() => inPage(orcaPage, `Boolean(document.querySelector('forca-element-picker'))`))
    .toBe(true)
  await shot(orcaPage, 'adblock-picker.png')

  // Pick the paragraph, widen to its box with ↑, and block with Enter. Picking clicks no link.
  await inPage(orcaPage, pointAt('#pitch', 'mousemove'))
  await inPage(orcaPage, pointAt('#pitch', 'click'))
  await inPage(orcaPage, pressKey('ArrowUp'))
  await inPage(orcaPage, pressKey('Enter'))
  await expect
    .poll(() => inPage(orcaPage, `Boolean(document.querySelector('forca-element-picker'))`))
    .toBe(false)
  expect(await inPage(orcaPage, hidden('.newsletter-box'))).toBe(true)
  expect(await inPage(orcaPage, hidden('#story'))).toBe(false)

  // The rule is in My filters, and the rebuilt engine hides the box on the next visit.
  await expect
    .poll(() =>
      orcaPage.evaluate(async () => (await window.api.fleet!.adblock.state()).settings.myFilters)
    )
    .toBe('localhost##aside.newsletter-box')
  await engineReady(orcaPage)
  await inPage(orcaPage, 'location.reload()')
  await expect
    .poll(() => inPage(orcaPage, hidden('.newsletter-box')), { timeout: 10_000 })
    .toBe(true)

  // Settings lists it; Show again brings it back.
  await orcaPage.evaluate(() => {
    const state = window.__store!.getState()
    state.openSettingsTarget({ pane: 'browser', repoId: null, sectionId: 'adblock-hidden' })
    state.openSettingsPage()
  })
  const row = orcaPage.locator('[data-adblock-hidden-row="localhost##aside.newsletter-box"]')
  await expect(row).toBeVisible({ timeout: 10_000 })
  await expect(orcaPage.locator('[data-adblock-my-filters]')).toHaveValue(
    'localhost##aside.newsletter-box'
  )
  await shot(orcaPage, 'adblock-hidden-settings.png')
  await row.locator('[data-adblock-show-again]').click()
  await expect(row).toHaveCount(0)
  await orcaPage.evaluate(() => window.__store!.getState().closeSettingsPage())
  await engineReady(orcaPage)
  await inPage(orcaPage, 'location.reload()')
  await expect
    .poll(() => inPage(orcaPage, hidden('.newsletter-box')), { timeout: 10_000 })
    .toBe(false)
})

test('Remove tracking from links opens and copies links without tracking parameters', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  await engineReady(orcaPage)
  await openPage(orcaPage, `${BASE}/page?utm_source=mail&keep=1&fbclid=abc`)
  await expect.poll(() => inPage(orcaPage, 'location.href')).toBe(`${BASE}/page?keep=1`)

  const clean = (url: string): Promise<string> =>
    orcaPage.evaluate((link) => window.api.fleet!.adblock.cleanLink(link), url)
  expect(await clean(`${BASE}/story?id=2&utm_source=news`)).toBe(`${BASE}/story?id=2`)

  await orcaPage.evaluate(() => window.api.fleet!.adblock.update({ cleanLinks: false }))
  expect(await clean(`${BASE}/story?id=2&utm_source=news`)).toBe(
    `${BASE}/story?id=2&utm_source=news`
  )
})

test('runs uBlock procedural rules: text, parent, remove, style and XPath', async ({
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  await engineReady(orcaPage)
  await openPage(orcaPage, `${BASE}/page`)
  const state = `(() => {
    const shown = (id) => {
      const element = document.getElementById(id)
      return element ? getComputedStyle(element).display !== 'none' : 'gone'
    }
    return {
      sponsored: shown('promo1'),
      ours: shown('promo2'),
      late: shown('promo3'),
      card: shown('card1'),
      overlay: shown('overlay'),
      xpath: shown('xp'),
      dim: getComputedStyle(document.getElementById('dim')).opacity
    }
  })()`
  await expect
    .poll(() => inPage(orcaPage, state), { timeout: 10_000 })
    .toEqual({
      sponsored: false,
      ours: true,
      late: false,
      card: false,
      overlay: 'gone',
      xpath: false,
      dim: '0.25'
    })
})
