import { createServer, type Server } from 'node:http'
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { makeShapeStub, openPage, setUpShapes, shot } from './reading-shapes-e2e-setup'

// Forca fork only (fleet/plans/wikipedia.md, "Images"): a wiki article's pictures read the way
// Wikiwand shows them: a cover banner under the title, sharp pictures beside the text, galleries as
// tiles, and a full-screen viewer with every picture of the article. A local page stands in for
// Wikipedia; its APIs answer "nothing" so no call leaves.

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
  '/img/flag.svg': svg(24, 16, '#c33'),
  '/img/g1.svg': svg(400, 300, '#5b7f5a'),
  '/img/g2.svg': svg(300, 400, '#8a5b7f'),
  '/img/g3.svg': svg(400, 300, '#7f6a5b')
}

const PAGE = `<!doctype html><html lang="en"><head><title>${TITLE}</title><meta charset="utf-8">
<style>body{font:15px/1.5 sans-serif;margin:0 auto;max-width:960px;padding:24px 24px 1600px}
.infobox{float:right;border:1px solid #aaa;margin-left:16px}</style>
<script>window.mw = { config: { get: function (key) { return key === 'wgKartographerMapServer' ? location.origin : undefined } } }</script></head>
<body><h1 id="firstHeading">Lighthouse</h1>
<span id="coordinates"><a href="https://geohack.toolforge.org/geohack.php?pagename=Lighthouse&amp;params=50.1_N_5.2_W_type:landmark"><span class="geo">50.1; -5.2</span></a></span>
<div id="mw-content-text"><div class="mw-parser-output">
<div class="shortdescription nomobile noexcerpt">Tower that guides ships</div>
<table class="infobox"><tbody>
<tr><td colspan="2" class="infobox-image"><a href="/wiki/File:Tower.svg" class="mw-file-description"><img src="/img/tower.svg" alt="Tower" width="220" height="300" data-file-width="1100" data-file-height="1500"></a><div class="infobox-caption">A stone tower, 1890</div></td></tr>
<tr><th scope="row" class="infobox-label">Use</th><td class="infobox-data">Navigation</td></tr>
</tbody></table>
<p>A <b>lighthouse</b> is a tower that sends out light to guide ships at sea. <img src="/img/flag.svg" width="24" height="16" alt="flag"></p>
${many(4)}
<figure typeof="mw:File/Thumb"><a href="/wiki/File:Coast.jpg" class="mw-file-description"><img src="/img/coast-250.svg" srcset="/img/coast-500.svg 2x" width="250" height="160" data-file-width="3000" data-file-height="1920" class="mw-file-element"></a><figcaption>The light over a rocky coast at dusk</figcaption></figure>
${many(4)}
<figure typeof="mw:File/Thumb"><a href="/wiki/File:Lamp.jpg" class="mw-file-description"><img src="/img/lamp-200.svg" width="200" height="320" data-file-width="1200" data-file-height="1920" class="mw-file-element"></a><figcaption>The lamp room, seen from below</figcaption></figure>
${many(4)}
<div class="mw-heading mw-heading2"><h2 id="Gallery">Gallery</h2></div>
<ul class="gallery mw-gallery-traditional">
<li class="gallerybox"><div class="thumb"><a href="/wiki/File:G1.jpg" class="mw-file-description"><img src="/img/g1.svg" width="120" height="90" data-file-width="800" data-file-height="600"></a></div><div class="gallerytext">A keeper's cottage</div></li>
<li class="gallerybox"><div class="thumb"><a href="/wiki/File:G2.jpg" class="mw-file-description"><img src="/img/g2.svg" width="90" height="120" data-file-width="600" data-file-height="800"></a></div><div class="gallerytext">The spiral stair</div></li>
<li class="gallerybox"><div class="thumb"><a href="/wiki/File:G3.jpg" class="mw-file-description"><img src="/img/g3.svg" width="120" height="90" data-file-width="800" data-file-height="600"></a></div><div class="gallerytext">Fog over the bay</div></li>
</ul>
${many(2)}
</div></div></body></html>`

const WIKI_PORT = 20_000 + Math.floor(Math.random() * 20_000)
test.use({ orcaAppExtraEnv: { FORCA_E2E_WIKI_API: `http://127.0.0.1:${WIKI_PORT}/w/api.php` } })

// A one-pixel blue map: what matters is that the page fetched it and the cover shows it.
const MAP_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqPv/HwAEhgJAVKzOqwAAAABJRU5ErkJggg==',
  'base64'
)
const mapRequests: string[] = []

function serveWiki(): Promise<{ server: Server; base: string }> {
  const server = createServer((request, response) => {
    const url = request.url ?? '/'
    if (url.startsWith('/img/osm-intl,')) {
      // The map server: the page fetches the map for the place by the title.
      mapRequests.push(url)
      response.setHeader('content-type', 'image/png')
      response.setHeader('access-control-allow-origin', '*')
      response.end(MAP_PNG)
      return
    }
    if (url.startsWith('/w/api.php') && url.includes('prop=imageinfo')) {
      // The viewer asks who made a picture: the coast photo has an author and a license.
      const title = new URL(url, 'http://wiki.test').searchParams.get('titles')
      const meta = {
        Artist: { value: '<a href="//commons.wikimedia.org/wiki/User:Jane">Jane Keeper</a>' },
        LicenseShortName: { value: 'CC BY-SA 4.0' },
        LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0' }
      }
      const pages =
        title === 'File:Coast.jpg' ? [{ title, imageinfo: [{ extmetadata: meta }] }] : []
      response.setHeader('content-type', 'application/json')
      response.end(JSON.stringify({ query: { pages } }))
      return
    }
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

    // A cover under the title, as on Wikiwand: the lead picture, a tile, and a map of the place
    // (it is one: the page has coordinates). The infobox card then leaves out its own copy of the
    // lead picture.
    const cover = view.locator('[data-reading-wiki-cover]')
    await expect(cover).toHaveAttribute('data-reading-wiki-cover', 'tiles')
    const map = cover.locator('[data-reading-cover-image="map"]')
    await expect(map).toBeVisible()
    await expect(map.locator('img')).toHaveAttribute('src', /^data:image\/png;base64,/)
    await expect(map).toHaveAccessibleName('Open the map')
    await expect(map.locator('[data-reading-cover-credit]')).toHaveText('© OpenStreetMap')
    expect(mapRequests.at(-1)).toBe('/img/osm-intl,15,50.10000,-5.20000,420x380@2x.png')
    await expect(cover.locator('button')).toHaveCount(3)
    await expect(cover.locator('[data-reading-cover-image="tile"]')).toHaveCount(1)
    await expect(view.locator('[data-reading-wiki-image]')).toBeHidden()
    const coverBox = await cover.boundingBox()
    expect((coverBox?.width ?? 0) / (coverBox?.height ?? 1)).toBeCloseTo(16 / 7, 1)

    // A picture in the text sits beside it, a third of the column wide, from its sharper copy.
    const wide = view.locator('[data-reading-figure="wide"]')
    await expect(wide).toHaveCount(1)
    await expect(wide.locator('img')).toHaveAttribute('src', /\/img\/coast-500\.svg$/)
    await expect(wide.locator('figcaption')).toHaveText('The light over a rocky coast at dusk')
    const layout = await wide.evaluate((node) => ({
      float: getComputedStyle(node).float,
      width: node.getBoundingClientRect().width,
      column: node.closest('article')?.clientWidth ?? 0
    }))
    expect(layout.float).toBe('right')
    expect(layout.width).toBeGreaterThanOrEqual(220)
    expect(layout.width).toBeLessThan(layout.column * 0.5)
    await expect(view.locator('[data-reading-figure="tall"]')).toHaveCount(1)
    // An icon in the text stays small, with no caption made from its alt text.
    const icon = view.locator('[data-reading-figure="small"]')
    await expect(icon.locator('figcaption')).toHaveCount(0)
    expect(await icon.evaluate((node) => getComputedStyle(node).float)).toBe('none')

    // A gallery is a row of tiles.
    const tiles = view.locator('[data-reading-figure="tile"]')
    await expect(tiles).toHaveCount(3)
    const tops = await tiles.evaluateAll((nodes) =>
      nodes.map((node) => Math.round(node.getBoundingClientRect().top))
    )
    expect(new Set(tops).size).toBe(1)
    await expect(tiles.first().locator('figcaption')).toHaveText("A keeper's cottage")

    // The bar counts the article's pictures (the infobox one first); the flag icon is not one.
    const all = view.locator('[data-reading-images-button]')
    await expect(all).toContainText('6')
    await shot(orcaPage, 'reading-images-cover.png')
    await wide.scrollIntoViewIfNeeded()
    await shot(orcaPage, 'reading-images-float.png')
    await tiles.first().scrollIntoViewIfNeeded()
    await shot(orcaPage, 'reading-images-gallery.png')

    // A picture opens the viewer at itself; arrows step through the others.
    await wide.locator('[data-reading-figure-open]').click()
    await expect(box).toBeVisible()
    await expect(count).toHaveText('2 of 6')
    await expect(box.locator('[data-reading-lightbox-caption]')).toHaveText(
      'The light over a rocky coast at dusk'
    )
    await expect(box.locator('[data-reading-lightbox-strip] button')).toHaveCount(6)
    // Its author and license, read from the wiki, as plain text; the license links to its terms.
    const credit = box.locator('[data-reading-lightbox-credit]')
    await expect(credit.locator('[data-reading-lightbox-author]')).toHaveText('By Jane Keeper')
    await expect(credit.locator('button[data-reading-lightbox-license]')).toHaveText('CC BY-SA 4.0')
    await shot(orcaPage, 'reading-images-viewer.png')
    await orcaPage.keyboard.press('ArrowRight')
    await expect(count).toHaveText('3 of 6')
    // A picture the wiki knows nothing about shows no credit line.
    await expect(credit).toHaveCount(0)
    await expect(box.locator('[data-reading-lightbox-caption]')).toHaveText(
      'The lamp room, seen from below'
    )
    await orcaPage.keyboard.press('ArrowRight')
    await expect(box.locator('[data-reading-lightbox-caption]')).toHaveText("A keeper's cottage")
    await expect(count).toHaveText('4 of 6')
    // Back past the first picture wraps round to the last.
    for (let step = 0; step < 4; step++) {
      await orcaPage.keyboard.press('ArrowLeft')
    }
    await expect(count).toHaveText('6 of 6')
    await box.locator('[data-reading-lightbox-strip] button').nth(1).click()
    await expect(count).toHaveText('2 of 6')

    // Z shows the picture at full size and back.
    await orcaPage.keyboard.press('z')
    await expect(box).toHaveAttribute('data-zoomed', '')
    await box.locator('[data-reading-lightbox-zoom]').click()
    await expect(box).not.toHaveAttribute('data-zoomed', '')

    // The wheel zooms in toward the pointer; a drag moves the zoomed picture; a click fits it again.
    const picture = box.locator('[data-reading-lightbox-zoom]')
    const transform = (): Promise<string> =>
      picture.evaluate((node) => (node instanceof HTMLElement ? node.style.transform : ''))
    const area = await picture.boundingBox()
    if (!area) {
      throw new Error('the picture has no box')
    }
    const at = { x: area.x + area.width * 0.75, y: area.y + area.height / 2 }
    await orcaPage.mouse.move(at.x, at.y)
    await orcaPage.mouse.wheel(0, -400)
    await expect(picture).toHaveAttribute('data-scaled', '')
    const zoomedIn = await transform()
    expect(zoomedIn).toContain('scale(')
    await orcaPage.mouse.down()
    await orcaPage.mouse.move(at.x - 80, at.y + 30, { steps: 4 })
    await orcaPage.mouse.up()
    await expect(picture).toHaveAttribute('data-scaled', '')
    expect(await transform()).not.toBe(zoomedIn)
    await picture.click()
    await expect(picture).not.toHaveAttribute('data-scaled', '')
    // A trackpad pinch reaches the page as a wheel with ctrlKey; the next picture starts at the fit.
    await picture.dispatchEvent('wheel', {
      deltaY: -40,
      ctrlKey: true,
      clientX: at.x,
      clientY: at.y,
      bubbles: true,
      cancelable: true
    })
    await expect(picture).toHaveAttribute('data-scaled', '')
    await orcaPage.keyboard.press('ArrowRight')
    await expect(count).toHaveText('3 of 6')
    await expect(picture).not.toHaveAttribute('data-scaled', '')
    await orcaPage.keyboard.press('ArrowLeft')

    // Escape closes only the viewer; the reading view stays.
    await orcaPage.keyboard.press('Escape')
    await expect(box).toHaveCount(0)
    await expect(view).toBeVisible()

    // A gallery tile and the cover open it too, and the bar button opens it at the first picture.
    await tiles.nth(2).locator('[data-reading-figure-open]').click()
    await expect(count).toHaveText('6 of 6')
    await box.locator('[data-reading-lightbox-close]').click()
    await cover.locator('[data-reading-cover-image="lead"]').click()
    await expect(count).toHaveText('1 of 6')
    await expect(box.locator('[data-reading-lightbox-caption]')).toHaveText('A stone tower, 1890')
    // The cover's main picture links to its own page too (author and license).
    await expect(box.locator('[data-reading-lightbox-page]')).toBeVisible()
    await box.locator('[data-reading-lightbox-close]').click()
    await expect(box).toHaveCount(0)
    await all.click()
    await expect(count).toHaveText('1 of 6')
    await box.locator('[data-reading-lightbox-backdrop]').click({ position: { x: 5, y: 5 } })
    await expect(box).toHaveCount(0)
    await expect(view).toBeVisible()
  } finally {
    server.close()
  }
})
