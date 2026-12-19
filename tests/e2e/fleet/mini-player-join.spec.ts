// Forca fork: the mini player's bar joins the video window and drags it along
// (fleet/plans/media-player.md, FOR-466). A plain floating window stands in for Chromium's
// picture-in-picture window, which needs a real click to open. It shows on the screen briefly.
import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

type Box = { x: number; y: number; width: number; height: number }

test('the bar joins the video window flush, and dragging the bar moves both', async ({
  electronApp,
  orcaPage
}) => {
  test.skip(process.platform !== 'darwin', 'The join uses a Mac add-on')
  await waitForSessionReady(orcaPage)
  const video: Box = await electronApp.evaluate(async ({ BrowserWindow, screen }) => {
    const area = screen.getPrimaryDisplay().workArea
    const win = new BrowserWindow({
      x: area.x + area.width - 560,
      y: area.y + area.height - 320,
      width: 480,
      height: 270,
      frame: false,
      show: false,
      skipTaskbar: true
    })
    win.setAlwaysOnTop(true, 'floating')
    await win.loadURL('data:text/html,<title>fake-video</title><body style="background:%2308f">')
    win.showInactive()
    return win.getBounds()
  })
  const barShadow = (): Promise<boolean | null> =>
    electronApp.evaluate(({ BrowserWindow }) => {
      const bar = BrowserWindow.getAllWindows().find((w) =>
        w.webContents.getURL().includes('fleet-mini-player.html')
      )
      return bar ? bar.hasShadow() : null
    })
  const readBounds = (): Promise<{ bar: Box | null; video: Box | null }> =>
    electronApp.evaluate(({ BrowserWindow }) => {
      const all = BrowserWindow.getAllWindows()
      const bar = all.find((w) => w.webContents.getURL().includes('fleet-mini-player.html'))
      const fake = all.find((w) => w.webContents.getURL().includes('fake-video'))
      return { bar: bar?.getBounds() ?? null, video: fake?.getBounds() ?? null }
    })
  try {
    const opened = electronApp.waitForEvent('window', (page) =>
      page.url().includes('fleet-mini-player.html')
    )
    await orcaPage.evaluate(() => {
      window.api.fleet?.miniPlayer.open('video')
      window.api.fleet?.miniPlayer.update({
        mode: 'video',
        pageId: 'e2e-join',
        title: 'A video to join',
        artist: 'Forca',
        artwork: null,
        faviconUrl: null,
        site: 'youtube.com',
        space: '',
        paused: false,
        ended: false,
        time: 5,
        duration: 100,
        rate: 1,
        volume: 1,
        muted: false,
        hasNext: false,
        chapters: [],
        captions: null,
        quality: null,
        qualities: [],
        loop: false,
        skipSponsors: null,
        alwaysOnTop: true
      })
    })
    const mini = await opened
    // Flush on top of the video, as wide as it.
    await expect
      .poll(async () => (await readBounds()).bar, { timeout: 15_000 })
      .toEqual({ x: video.x, y: video.y - 92, width: video.width, height: 92 })
    await expect(mini.locator('[data-mini-shell]')).toHaveAttribute('data-video-side', 'below')
    // No shadow from the bar onto the video.
    await expect.poll(barShadow).toBe(false)

    // Dragging the bar moves the video window with it, and they stay joined.
    const bar = (await readBounds()).bar!
    await mini.evaluate(
      ({ from }) => {
        const api = window.api.fleet!.miniPlayer
        api.drag({ phase: 'start', x: from.x, y: from.y })
        api.drag({ phase: 'move', x: from.x - 300, y: from.y - 200 })
        api.drag({ phase: 'end', x: from.x - 300, y: from.y - 200 })
      },
      { from: { x: bar.x + 20, y: bar.y + 20 } }
    )
    await expect
      .poll(async () => (await readBounds()).video)
      .toEqual({ ...video, x: video.x - 300, y: video.y - 200 })
    await expect
      .poll(async () => (await readBounds()).bar)
      .toEqual({ x: video.x - 300, y: video.y - 200 - 92, width: video.width, height: 92 })
  } finally {
    await orcaPage.evaluate(() => window.api.fleet?.miniPlayer.update(null))
    await electronApp.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()
        .find((w) => w.webContents.getURL().includes('fake-video'))
        ?.destroy()
    })
  }
})
