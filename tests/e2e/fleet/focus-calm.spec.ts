import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { openPage } from './reading-shapes-e2e-setup'

// Forca fork only: calm pages (fleet/plans/focus-tools.md, step 3). The browser's session answers
// https://www.reddit.com/ and https://www.youtube.com/ with small local pages that copy the parts
// the calm rules touch (not real content), so the rules that match by host run as on the real sites.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const REDDIT = 'https://www.reddit.com'

/** Runs `script` in the page whose address starts with `prefix`. */
function inPage(orca: Page, prefix: string, script: string): Promise<unknown> {
  return orca.evaluate(
    async ({ wanted, source }) => {
      const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
        (candidate) => {
          try {
            return candidate.getURL().startsWith(wanted)
          } catch {
            return false
          }
        }
      )
      return webview ? webview.executeJavaScript(source) : null
    },
    { wanted: prefix, source: script }
  )
}

function pageUrls(orca: Page): Promise<string[]> {
  return orca.evaluate(() =>
    Object.values(window.__store!.getState().browserPagesByWorkspace)
      .flat()
      .map((page) => page.url)
  )
}

async function shot(orca: Page, name: string): Promise<void> {
  if (SCREENSHOTS) {
    await orca.screenshot({ path: path.join(SCREENSHOTS, name) })
  }
}

async function openCalmPanel(orca: Page): Promise<void> {
  await orca.locator('[data-forca-focus-pill]').click()
  await orca.locator('[data-forca-focus-open-calm]').click()
  await expect(orca.locator('[data-forca-calm-panel]')).toBeVisible()
}

test('calm pages: a feed becomes one search box, other pages lose their sidebars', async ({
  orcaPage,
  electronApp
}) => {
  // Builds and starts the app, then loads six small pages.
  test.setTimeout(180_000)
  await electronApp.evaluate(({ session }) => {
    const page = (title: string, body: string): string =>
      `<!doctype html><title>${title}</title><body>${body}</body>`
    const pages = (url: URL): string => {
      if (url.host === 'www.youtube.com') {
        return page('YouTube', '<ytd-browse page-subtype="home">Recommended videos</ytd-browse>')
      }
      if (url.pathname === '/search/') {
        return page('Reddit search', `<h1>Results for ${url.searchParams.get('q') ?? ''}</h1>`)
      }
      const sidebar = '<div id="right-sidebar-container">Trending today</div>'
      if (url.pathname === '/r/typescript/') {
        return page('r/typescript', `<h1>r/typescript</h1>${sidebar}`)
      }
      return page('Reddit - Home', `<shreddit-feed>Endless posts</shreddit-feed>${sidebar}`)
    }
    session.fromPartition('persist:orca-browser').protocol.handle('https', (request) => {
      const url = new URL(request.url)
      const known = url.host === 'www.reddit.com' || url.host === 'www.youtube.com'
      return new Response(known ? pages(url) : 'not here', {
        headers: { 'content-type': 'text/html; charset=utf-8' }
      })
    })
  })
  await waitForSessionReady(orcaPage)

  // Turn Reddit calm on from the Focus popover.
  await openCalmPanel(orcaPage)
  await orcaPage.locator('[data-forca-calm-switch="reddit"]').click()
  await expect(orcaPage.locator('[data-forca-focus-open-calm]')).toHaveCount(0)
  await orcaPage.locator('[data-forca-calm-back]').click()
  await expect(orcaPage.locator('[data-forca-focus-open-calm]')).toContainText('1 on')
  await orcaPage.keyboard.press('Escape')

  // The home feed is covered by one search box; a search goes to Reddit's own search.
  await openPage(orcaPage, `${REDDIT}/`, 'Reddit - Home')
  const card = orcaPage.locator('[data-forca-calm-feed="reddit"]')
  await expect(card).toBeVisible()
  await shot(orcaPage, 'focus-calm-feed.png')
  await card.locator('[data-forca-calm-search]').fill('typescript generics')
  await card.locator('[data-forca-calm-search]').press('Enter')
  await expect(card).toHaveCount(0)
  await expect.poll(() => pageUrls(orcaPage)).toContain(`${REDDIT}/search/?q=typescript%20generics`)

  // Other pages of the site show, without the sidebar.
  await openPage(orcaPage, `${REDDIT}/r/typescript/`, 'r/typescript')
  await expect(card).toHaveCount(0)
  const sidebarShown = `getComputedStyle(document.getElementById('right-sidebar-container')).display !== 'none'`
  await expect.poll(() => inPage(orcaPage, `${REDDIT}/r/typescript/`, sidebarShown)).toBe(false)

  // "Show feed once" lets this page show it; Settings opens the calm list.
  await openPage(orcaPage, `${REDDIT}/`, 'Reddit - Home')
  await expect(card).toBeVisible()
  await card.locator('[data-forca-calm-show-once]').click()
  await expect(card).toHaveCount(0)
  await openPage(orcaPage, `${REDDIT}/`, 'Reddit - Home')
  await card.locator('[data-forca-calm-settings]').click()
  await expect(orcaPage.locator('[data-forca-calm-panel]')).toBeVisible()

  // YouTube's switch is the video Focus switch: one setting, two places.
  await orcaPage.locator('[data-forca-calm-switch="youtube"]').click()
  const videoFocus = (): Promise<boolean> =>
    orcaPage.evaluate(
      () => JSON.parse(localStorage.getItem('forca.video.settings.v1') ?? '{}').focus === true
    )
  await expect.poll(videoFocus).toBe(true)
  // Turning Reddit off takes its card away and gives the sidebar back.
  await orcaPage.locator('[data-forca-calm-switch="reddit"]').click()
  await orcaPage.keyboard.press('Escape')
  await expect(card).toHaveCount(0)
  await expect.poll(() => inPage(orcaPage, `${REDDIT}/r/typescript/`, sidebarShown)).toBe(true)

  await openPage(orcaPage, 'https://www.youtube.com/', 'YouTube')
  const youtube = orcaPage.locator('[data-forca-calm-feed="youtube"]')
  await expect(youtube).toBeVisible()
  await expect(youtube).toContainText('Feed, Shorts and suggestions are hidden')
  await shot(orcaPage, 'focus-calm-youtube.png')
})
