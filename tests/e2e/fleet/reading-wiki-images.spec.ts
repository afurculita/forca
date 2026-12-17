import { createServer, type Server } from 'node:http'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { makeShapeStub, openPage, setUpShapes, shot } from './reading-shapes-helpers'

// Forca fork only (fleet/plans/reading-mode.md, "Images"): a wiki article's pictures read large and
// sharp, and open in a full-screen viewer with the article's other images, like Wikipedia's own
// Media Viewer. A local page stands in for Wikipedia; its APIs answer "nothing" so no call leaves.

const TITLE = 'Lighthouse - Wikipedia'

const para = (n: number): string =>
  `<p>Lighthouses ${n}. This paragraph gives the article real length to read, and it keeps to one ` +
  `calm idea per sentence so a reader can follow it without effort, as part ${n}.</p>`

const many = (count: number): string =>
  Array.from({ length: count }, (_, index) => para(index + 1)).join('\n')

const svg = (width: number, height: number, fill: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="${fill}"/><circle cx="${width / 2}" cy="${height / 2}" r="${Math.min(width, height) / 4}" fill="#fff8"/></svg>`

const IMAGES: Record<string, string> = {
  '/img/tower.svg': svg(220, 300, '#7a8fa6'),
  '/img/coast-250.svg': svg(250, 160, '#3f6e8c'),
  '/img/coast-500.svg': svg(1000, 640, '#2f5e7c'),
  '/img/lamp-200.svg': svg(200, 320, '#b58b3d'),
  '/img/flag.svg': svg(24, 16, '#c33')
}

const PAGE = `<!doctype html><html lang="en"><head><title>${TITLE}</title><meta charset="utf-8">
<style>body{font:15px/1.5 sans-serif;margin:0 auto;max-width:960px;padding:24px 24px 1600px}
.infobox{float:right;border:1px solid #aaa;margin-left:16px}</style></head>
<body><h1 id="firstHeading">Lighthouse</h1>
<div id="mw-content-text"><div class="mw-parser-output">
<div class="shortdescription nomobile noexcerpt">Tower that guides ships</div>
<table class="infobox"><tbody>
<tr><td colspan="2" class="infobox-image"><img src="/img/tower.svg" alt="Tower" width="220" height="300"><div class="infobox-caption">A stone tower, 1890</div></td></tr>
<tr><th scope="row" class="infobox-label">Use</th><td class="infobox-data">Navigation</td></tr>
</tbody></table>
<p>A <b>lighthouse</b> is a tower that sends out light to guide ships at sea. <img src="/img/flag.svg" width="24" height="16" alt="flag"></p>
${many(4)}
<figure typeof="mw:File/Thumb"><a href="/wiki/File:Coast.jpg" class="mw-file-description"><img src="/img/coast-250.svg" srcset="/img/coast-500.svg 2x" width="250" height="160" data-file-width="3000" data-file-height="1920" class="mw-file-element"></a><figcaption>The light over a rocky coast at dusk</figcaption></figure>
${many(4)}
<figure typeof="mw:File/Thumb"><a href="/wiki/File:Lamp.jpg" class="mw-file-description"><img src="/img/lamp-200.svg" width="200" height="320" data-file-width="1200" data-file-height="1920" class="mw-file-element"></a><figcaption>The lamp room, seen from below</figcaption></figure>
${many(4)}
</div></div></body></html>`

const WIKI_PORT = 20_000 + Math.floor(Math.random() * 20_000)
test.use({ orcaAppExtraEnv: { FORCA_E2E_WIKI_API: `http://127.0.0.1:${WIKI_PORT}/w/api.php` } })

function serveWiki(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const url = request.url ?? '/'
    if (url.startsWith('/w/api.php')) {
      response.setHeader('content-type', 'application/json')
      response.end(JSON.stringify({ query: { search: [], pages: { '-1': { missing: '' } } } }))
      return
    }
    if (url.startsWith('/api/rest_v1/')) {
      response.statusCode = 404
      response.end('{}')
      return
    }
    const image = IMAGES[url]
    if (image) {
      response.setHeader('content-type', 'image/svg+xml')
      response.end(image)
      return
    }
    response.setHeader('content-type', 'text/html; charset=utf-8')
    response.end(PAGE)
  })
  return new Promise((resolve) => {
    server.listen(WIKI_PORT, '127.0.0.1', () => {
      resolve({ server, base: `http://127.0.0.1:${WIKI_PORT}` })
    })
  })
}

const { wrapperPath } = makeShapeStub()

test('wiki images read large and open in a full-screen viewer', async ({ orcaPage }) => {
  const { server, base } = await serveWiki()
  const view = orcaPage.locator('[data-reading-view]')
  const box = orcaPage.locator('[data-reading-lightbox]')
  const count = box.locator('[data-reading-lightbox-count]')
  try {
    await setUpShapes(orcaPage, wrapperPath)
    await openPage(orcaPage, `${base}/wiki/Lighthouse`, TITLE)
    const button = orcaPage.locator('[data-reading-button]:visible')
    await expect(button).toHaveCount(1, { timeout: 10_000 })
    await button.click()
    await expect(view).toHaveAttribute('data-reading-shape', 'wiki')

    // A wide picture fills the column with its sharper srcset copy; a tall one stays whole.
    const wide = view.locator('[data-reading-figure="wide"]')
    await expect(wide).toHaveCount(1)
    await expect(wide.locator('img')).toHaveAttribute('src', /\/img\/coast-500\.svg$/)
    await expect(wide.locator('figcaption')).toHaveText('The light over a rocky coast at dusk')
    const columnWidth = await view.locator('article').evaluate((node) => node.clientWidth)
    const shownWidth = await wide.locator('img').evaluate((node) => node.clientWidth)
    expect(shownWidth).toBeGreaterThan(Math.min(columnWidth - 40, 500))
    await expect(view.locator('[data-reading-figure="tall"]')).toHaveCount(1)

    // The bar counts the article's pictures (the infobox one first); the flag icon is not one.
    const all = view.locator('[data-reading-images-button]')
    await expect(all).toContainText('3')
    await shot(orcaPage, 'reading-images-column.png')

    // A picture opens the viewer at itself; arrows step through the others.
    await wide.locator('[data-reading-figure-open]').click()
    await expect(box).toBeVisible()
    await expect(count).toHaveText('2 of 3')
    await expect(box.locator('[data-reading-lightbox-caption]')).toHaveText(
      'The light over a rocky coast at dusk'
    )
    await expect(box.locator('[data-reading-lightbox-strip] button')).toHaveCount(3)
    await shot(orcaPage, 'reading-images-viewer.png')
    await orcaPage.keyboard.press('ArrowRight')
    await expect(count).toHaveText('3 of 3')
    await expect(box.locator('[data-reading-lightbox-caption]')).toHaveText(
      'The lamp room, seen from below'
    )
    await orcaPage.keyboard.press('ArrowRight')
    await expect(count).toHaveText('1 of 3')
    await box.locator('[data-reading-lightbox-strip] button').nth(1).click()
    await expect(count).toHaveText('2 of 3')

    // Z shows the picture at full size and back.
    await orcaPage.keyboard.press('z')
    await expect(box).toHaveAttribute('data-zoomed', '')
    await box.locator('[data-reading-lightbox-zoom]').click()
    await expect(box).not.toHaveAttribute('data-zoomed', '')

    // Escape closes only the viewer; the reading view stays.
    await orcaPage.keyboard.press('Escape')
    await expect(box).toHaveCount(0)
    await expect(view).toBeVisible()

    // The infobox picture opens it too, and the bar button opens it at the first picture.
    await view.locator('[data-reading-wiki-image] img').click()
    await expect(count).toHaveText('1 of 3')
    await box.locator('[data-reading-lightbox-close]').click()
    await expect(box).toHaveCount(0)
    await all.click()
    await expect(count).toHaveText('1 of 3')
    await box.locator('[data-reading-lightbox-backdrop]').click({ position: { x: 5, y: 5 } })
    await expect(box).toHaveCount(0)
    await expect(view).toBeVisible()
  } finally {
    server.close()
  }
})
