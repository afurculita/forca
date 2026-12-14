import { createServer, type Server } from 'node:http'
import { writeFileSync } from 'node:fs'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import {
  getActiveWorktreeId,
  getBrowserTabs,
  waitForSessionReady
} from '../desktop/renderer-probes/store'
import { sendOutsideLinksToLinkWindow } from './spaces-e2e-helpers'

// Forca fork only: a link from another app opens the link window, and the picker sends it to a workspace.
// Run after each upstream sync: it fails when an upstream change breaks one of the fork's hooks.

function servePage(): Promise<{ server: Server; url: string }> {
  const server = createServer((request, response) => {
    if (request.url === '/report.zip') {
      response.setHeader('content-type', 'application/zip')
      response.setHeader('content-disposition', 'attachment; filename="report.zip"')
      response.end('PK')
      return
    }
    response.setHeader('content-type', 'text/html')
    response.end(
      '<title>Fleet link page</title><h1 style="font:600 40px system-ui">Fleet link page</h1>'
    )
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolve({ server, url: `http://127.0.0.1:${port}/article` })
    })
  })
}

test('a link from another app opens the link window and is sent to the chosen workspace', async ({
  electronApp,
  orcaPage
}, testInfo) => {
  await waitForSessionReady(orcaPage)
  // Outside links open in the current space by default; this test is about the link window.
  await sendOutsideLinksToLinkWindow(orcaPage)
  const { server, url } = await servePage()

  const openLink = async (link: string): Promise<Page> => {
    const opened = electronApp.waitForEvent('window', (page) =>
      page.url().includes('fleet-link.html')
    )
    await electronApp.evaluate(({ app }, target) => {
      app.emit('open-url', { preventDefault: () => undefined }, target)
    }, link)
    return opened
  }
  const shot = (page: Page, name: string) =>
    page.screenshot({ path: testInfo.outputPath(`${name}.png`) })
  // The page is its own view under the top bar; a hidden window does not composite the two.
  const pageShot = async (name: string): Promise<void> => {
    const png = await electronApp.evaluate(async ({ webContents }) => {
      const page = webContents.getAllWebContents().find((c) => c.getURL().includes('/article'))
      return page ? (await page.capturePage()).toPNG().toString('base64') : ''
    })
    writeFileSync(testInfo.outputPath(`${name}-page.png`), Buffer.from(png, 'base64'))
  }

  try {
    const linkPage = await openLink(url)
    await expect(linkPage.getByText('Choose workspace')).toBeVisible()
    await expect.poll(() => linkPage.evaluate(() => document.title)).toBe('Fleet link page')
    await shot(linkPage, 'link-window')
    await pageShot('link-window')

    await linkPage.getByText('Choose workspace').click()
    const rows = linkPage.locator('[data-slot="command-item"]')
    await expect(rows.first()).toBeVisible()
    await shot(linkPage, 'picker')

    // Pick a workspace other than the one on screen, so the switch is visible.
    const before = (await getActiveWorktreeId(orcaPage))?.toLowerCase()
    const values = await rows.evaluateAll((items) =>
      items.map((item) => item.getAttribute('data-value'))
    )
    const index = values.findIndex((value) => value?.toLowerCase() !== before)
    expect(index).toBeGreaterThanOrEqual(0)
    const closed = linkPage.waitForEvent('close')
    await rows.nth(index).click()
    await closed

    await expect
      .poll(async () => {
        const active = await getActiveWorktreeId(orcaPage)
        return active
          ? (await getBrowserTabs(orcaPage, active)).some((tab) => tab.url === url)
          : false
      })
      .toBe(true)
    const chosen = (await getActiveWorktreeId(orcaPage)) ?? ''
    expect(chosen.toLowerCase()).not.toBe(before)

    // The next link offers the workspace used last; its button sends there.
    const second = await openLink(`${url}?second`)
    const openIn = second.getByText(/^Open in /)
    await expect(openIn).toBeVisible()
    await shot(second, 'link-window-with-target')
    const secondClosed = second.waitForEvent('close')
    await openIn.click()
    await secondClosed
    await expect
      .poll(async () =>
        (await getBrowserTabs(orcaPage, chosen)).some((tab) => tab.url === `${url}?second`)
      )
      .toBe(true)

    // A link that is a file: Orca saves it to Downloads and the empty link window closes.
    // It can close before its top bar loads, so watch the window itself in main.
    const downloadWindowClosed = electronApp.evaluate(
      ({ app }) =>
        new Promise<boolean>((resolve) => {
          app.once('browser-window-created', (_event, window) =>
            window.once('closed', () => resolve(true))
          )
        })
    )
    await electronApp.evaluate(
      ({ app }, target) => {
        app.emit('open-url', { preventDefault: () => undefined }, target)
      },
      url.replace('/article', '/report.zip')
    )
    expect(await downloadWindowClosed).toBe(true)
  } finally {
    server.close()
  }
})
