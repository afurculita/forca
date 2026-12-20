import { createServer, type Server } from 'node:http'
import path from 'node:path'
import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { activeRepo, turnSpacesOn } from './spaces-e2e-setup'

// Forca fork only (fleet/plans/media-player.md, step 1, LOCAL-387): a page that plays a quiet tone
// shows up in Forca's "now playing" list with its media session title, and Forca can pause it,
// seek it and change its speed from outside the page.

const SCREENSHOTS = process.env.FORCA_E2E_SCREENSHOT_DIR
const PORT = 41000 + Math.floor(Math.random() * 9000)
const base = `http://127.0.0.1:${PORT}`

/** 20 seconds of a quiet 220 Hz tone as a 16-bit mono WAV. */
function toneWav(): Buffer {
  const rate = 8000
  const samples = rate * 20
  const data = Buffer.alloc(samples * 2)
  for (let i = 0; i < samples; i++) {
    data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 220 * i) / rate) * 3000), i * 2)
  }
  const head = Buffer.alloc(44)
  head.write('RIFF', 0)
  head.writeUInt32LE(36 + data.length, 4)
  head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(1, 22)
  head.writeUInt32LE(rate, 24)
  head.writeUInt32LE(rate * 2, 28)
  head.writeUInt16LE(2, 32)
  head.writeUInt16LE(16, 34)
  head.write('data', 36)
  head.writeUInt32LE(data.length, 40)
  return Buffer.concat([head, data])
}

const PAGE = `<!doctype html><html><head><title>Tone Fixture - Page</title></head><body>
<audio id="tone" src="/tone.wav" loop></audio>
<script>navigator.mediaSession.metadata = new MediaMetadata({ title: 'Tone Fixture Song', artist: 'Forca Tests' })</script>
</body></html>`

/** A page with a real video: a canvas picture and a quiet tone, started by window.startVideo(). */
function videoPage(title: string): string {
  return `<!doctype html><html><head><title>${title} - Page</title></head><body>
<canvas id="c" width="160" height="90"></canvas><video id="v" width="160" height="90"></video>
<script>
navigator.mediaSession.metadata = new MediaMetadata({ title: '${title}', artist: 'Forca Tests' })
window.startVideo = async () => {
  const video = document.getElementById('v')
  if (!video.srcObject) {
    const canvas = document.getElementById('c')
    const paint = canvas.getContext('2d')
    let frame = 0
    setInterval(() => { paint.fillStyle = frame++ % 2 ? '#246' : '#642'; paint.fillRect(0, 0, 160, 90) }, 100)
    const audio = new AudioContext()
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    gain.gain.value = 0.05
    const out = audio.createMediaStreamDestination()
    tone.connect(gain).connect(out)
    tone.start()
    const loaded = new Promise((done) => video.addEventListener('loadedmetadata', done, { once: true }))
    video.srcObject = new MediaStream([...canvas.captureStream(10).getVideoTracks(), ...out.stream.getAudioTracks()])
    await loaded
  }
  await video.play()
  return video.videoWidth > 0
}
</script></body></html>`
}

function serve(): Promise<Server> {
  const wav = toneWav()
  const server = createServer((request, response) => {
    if ((request.url ?? '').startsWith('/tone.wav')) {
      // Why: a browser can only seek a file whose server answers byte ranges, like real sites do.
      response.setHeader('content-type', 'audio/wav')
      response.setHeader('accept-ranges', 'bytes')
      const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range ?? '')
      if (range) {
        const start = Number(range[1])
        const end = range[2] ? Number(range[2]) : wav.length - 1
        response.statusCode = 206
        response.setHeader('content-range', `bytes ${start}-${end}/${wav.length}`)
        response.end(wav.subarray(start, end + 1))
        return
      }
      response.end(wav)
      return
    }
    response.setHeader('content-type', 'text/html')
    const url = request.url ?? ''
    response.end(
      url.startsWith('/video-a')
        ? videoPage('Video A')
        : url.startsWith('/video-b')
          ? videoPage('Video B')
          : url.startsWith('/plain')
            ? '<!doctype html><title>Plain Fixture</title><p>quiet</p>'
            : url.startsWith('/episode')
              ? PAGE.replace('Tone Fixture Song', 'Episode 212')
              : PAGE
    )
  })
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve(server)))
}

type Entry = {
  pageId: string
  tabId: string
  title: string
  artist: string
  paused: boolean
  time: number
  rate: number
  readAt: number
  startedAt: number
}

function entries(orca: Page): Promise<Entry[]> {
  return orca.evaluate(() => {
    const store = (
      window as unknown as Record<string, { getState: () => { byPage: Record<string, Entry> } }>
    ).__forcaNowPlayingStore
    return store ? Object.values(store.getState().byPage) : []
  })
}

function inTone(orca: Page, script: string): Promise<unknown> {
  return orca.evaluate(async (code): Promise<unknown> => {
    const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
      (candidate) => {
        try {
          return candidate.getURL().startsWith('http://127.0.0.1')
        } catch {
          return false
        }
      }
    )
    if (!webview) {
      throw new Error('no tone page')
    }
    return webview.executeJavaScript(code, true)
  }, script)
}

test('a playing page shows in now playing and Forca can pause, seek and speed it', async ({
  orcaPage
}) => {
  const server = await serve()
  try {
    await waitForSessionReady(orcaPage)
    await orcaPage.evaluate((url) => {
      const state = window.__store!.getState()
      state.createBrowserTab(state.activeWorktreeId ?? '', url, {
        browserRuntimeEnvironmentId: null
      })
    }, `${base}/`)
    await expect
      .poll(() => inTone(orcaPage, 'document.readyState').catch(() => null), { timeout: 20_000 })
      .toBe('complete')

    await inTone(orcaPage, "document.getElementById('tone').play().then(() => true)")
    await expect
      .poll(
        async () => (await entries(orcaPage)).find((entry) => entry.title === 'Tone Fixture Song'),
        { timeout: 15_000, message: 'the playing page never showed in now playing' }
      )
      .toMatchObject({ artist: 'Forca Tests', paused: false })
    const [entry] = await entries(orcaPage)

    const control = (command: Record<string, unknown>): Promise<boolean> =>
      orcaPage.evaluate(
        ({ pageId, cmd }) =>
          (
            window as unknown as Record<
              string,
              (pageId: string, command: Record<string, unknown>) => Promise<boolean>
            >
          ).__forcaNowPlayingControl(pageId, cmd),
        { pageId: entry.pageId, cmd: command }
      )

    expect(await control({ type: 'seekTo', time: 12 })).toBe(true)
    expect(await control({ type: 'rate', rate: 1.5 })).toBe(true)
    expect(await control({ type: 'pause' })).toBe(true)
    expect(await inTone(orcaPage, "document.getElementById('tone').paused")).toBe(true)
    const after = (await entries(orcaPage)).find((item) => item.pageId === entry.pageId)
    expect(after).toMatchObject({ paused: true, rate: 1.5 })
    expect(after!.time).toBeGreaterThanOrEqual(12)

    expect(await control({ type: 'play' })).toBe(true)
    expect(await inTone(orcaPage, "document.getElementById('tone').paused")).toBe(false)
  } finally {
    server.close()
  }
})

/** Runs a script in the test page whose address starts with this path. */
function inPage(orca: Page, pathStart: string, script: string): Promise<unknown> {
  return orca.evaluate(
    async ({ prefix, code }): Promise<unknown> => {
      const webview = Array.from(document.querySelectorAll<Electron.WebviewTag>('webview')).find(
        (candidate) => {
          try {
            return new URL(candidate.getURL()).pathname.startsWith(prefix)
          } catch {
            return false
          }
        }
      )
      if (!webview) {
        throw new Error(`no page at ${prefix}`)
      }
      return webview.executeJavaScript(code, true)
    },
    { prefix: pathStart, code: script }
  )
}

test('the rail shows what plays; its card pauses it and a click opens the page', async ({
  electronApp,
  orcaPage
}) => {
  const server = await serve()
  try {
    await waitForSessionReady(orcaPage)
    const openTab = (url: string): Promise<void> =>
      orcaPage.evaluate((target) => {
        const state = window.__store!.getState()
        state.createBrowserTab(state.activeWorktreeId ?? '', target, {
          browserRuntimeEnvironmentId: null
        })
      }, url)
    // The rail is an experimental setting; the person's own setup has it on.
    await orcaPage.evaluate(() =>
      window.__store!.getState().updateSettings({ experimentalAppRail: true })
    )
    await openTab(`${base}/`)
    await expect
      .poll(() => inTone(orcaPage, 'document.readyState').catch(() => null), { timeout: 20_000 })
      .toBe('complete')
    await inTone(orcaPage, "document.getElementById('tone').play().then(() => true)")

    const rail = orcaPage.locator('[data-now-playing-rail]')
    await expect(rail).toBeVisible({ timeout: 15_000 })
    await expect(rail).toHaveAttribute('data-paused', 'false')
    const [entry] = await entries(orcaPage)

    // Hover opens the card; its Pause pauses the page without leaving where you are.
    await rail.hover()
    const card = orcaPage.locator('[data-now-playing-card]')
    await expect(card).toBeVisible()
    await expect(card).toContainText('Tone Fixture Song')
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'now-playing-rail-card.png') })
    }
    await card.getByRole('button', { name: 'Pause', exact: true }).click()
    await expect.poll(() => inTone(orcaPage, "document.getElementById('tone').paused")).toBe(true)
    await expect(rail).toHaveAttribute('data-paused', 'true')

    // Another tab comes to the front; a click on the rail picture takes you back to the page.
    await openTab(`${base}/plain`)
    await expect
      .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeBrowserTabId))
      .not.toBe(entry.tabId)
    await orcaPage.mouse.move(0, 0)
    await rail.click()
    await expect
      .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeBrowserTabId))
      .toBe(entry.tabId)

    // Closing the mini player stops the sound.
    await inTone(orcaPage, "document.getElementById('tone').play().then(() => true)")
    await expect.poll(() => inTone(orcaPage, "document.getElementById('tone').paused")).toBe(false)
    const reopened = electronApp.waitForEvent('window', (page) =>
      page.url().includes('fleet-mini-player.html')
    )
    await orcaPage.locator('body').click({ position: { x: 5, y: 5 } })
    await orcaPage.keyboard.press('Meta+Alt+Shift+P')
    const again = await reopened
    const againPill = again.locator('[data-mini-player="audio"]')
    await expect(againPill).toBeVisible({ timeout: 15_000 })
    const gone = again.waitForEvent('close')
    await againPill.getByRole('button', { name: 'Close the mini player' }).click()
    await gone
    await expect.poll(() => inTone(orcaPage, "document.getElementById('tone').paused")).toBe(true)
  } finally {
    server.close()
  }
})

test('the playing tab gets sound bars on its sidebar row, and its space a dot in the dock', async ({
  orcaPage
}) => {
  const server = await serve()
  try {
    await waitForSessionReady(orcaPage)
    const repo = await activeRepo(orcaPage)
    await turnSpacesOn(orcaPage)
    await orcaPage.evaluate((id) => window.__forcaSpaces?.store.setState({ docked: [id] }), repo)
    await orcaPage.evaluate((url) => {
      const state = window.__store!.getState()
      state.createBrowserTab(state.activeWorktreeId ?? '', url, {
        browserRuntimeEnvironmentId: null
      })
    }, `${base}/`)
    await expect
      .poll(() => inTone(orcaPage, 'document.readyState').catch(() => null), { timeout: 20_000 })
      .toBe('complete')
    await inTone(orcaPage, "document.getElementById('tone').play().then(() => true)")

    // The page's row in the Tabs list shows moving bars; a click there mutes the tab.
    const sound = orcaPage.locator('[data-forca-workspace-open-tab] [data-chat-room-tree-sound]')
    await expect(sound).toHaveAttribute('data-chat-room-tree-sound', 'playing', {
      timeout: 15_000
    })
    await expect(sound.locator('[data-forca-sound-bars]')).toBeVisible()

    // The space that plays gets a dot under its square in the dock.
    const dot = orcaPage.locator(
      `[data-forca-space-dock-square="${repo}"] [data-forca-space-playing]`
    )
    await expect(dot).toBeVisible({ timeout: 15_000 })
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'now-playing-row-and-dock.png') })
    }

    await sound.click()
    await expect(sound).toHaveAttribute('data-chat-room-tree-sound', 'muted')

    // Paused, the dot goes away.
    await inTone(orcaPage, "document.getElementById('tone').pause()")
    await expect(dot).toHaveCount(0, { timeout: 15_000 })
  } finally {
    server.close()
  }
})

test('⌥⇧⌘P opens the sound pill over all apps; it pauses, and its title opens the page', async ({
  electronApp,
  orcaPage
}) => {
  const server = await serve()
  try {
    await waitForSessionReady(orcaPage)
    await orcaPage.evaluate((url) => {
      const state = window.__store!.getState()
      state.createBrowserTab(state.activeWorktreeId ?? '', url, {
        browserRuntimeEnvironmentId: null
      })
    }, `${base}/`)
    await expect
      .poll(() => inTone(orcaPage, 'document.readyState').catch(() => null), { timeout: 20_000 })
      .toBe('complete')
    await inTone(orcaPage, "document.getElementById('tone').play().then(() => true)")
    await expect
      .poll(async () => (await entries(orcaPage)).length, { timeout: 15_000 })
      .toBeGreaterThan(0)
    const [entry] = await entries(orcaPage)

    const opened = electronApp.waitForEvent('window', (page) =>
      page.url().includes('fleet-mini-player.html')
    )
    await orcaPage.locator('body').click({ position: { x: 5, y: 5 } })
    await orcaPage.keyboard.press('Meta+Alt+Shift+P')
    const mini = await opened

    const pill = mini.locator('[data-mini-player="audio"]')
    await expect(pill).toBeVisible({ timeout: 15_000 })
    await expect(pill).toContainText('Tone Fixture Song')
    // Over every app, on every desktop.
    expect(
      await electronApp.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()
          .find((win) => win.webContents.getURL().includes('fleet-mini-player.html'))
          ?.isAlwaysOnTop()
      )
    ).toBe(true)
    if (SCREENSHOTS) {
      await mini.screenshot({ path: path.join(SCREENSHOTS, 'mini-player-pill.png') })
    }

    await pill.getByRole('button', { name: 'Pause', exact: true }).click()
    await expect.poll(() => inTone(orcaPage, "document.getElementById('tone').paused")).toBe(true)
    await expect(pill.getByRole('button', { name: 'Play', exact: true })).toBeVisible()

    // The title opens the space and page, and the mini player closes.
    await orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      const other = Object.values(state.browserTabsByWorktree)
        .flat()
        .find((tab) => tab.id !== state.activeBrowserTabId)
      if (other) {
        state.setActiveBrowserTab(other.id)
      }
    })
    const closed = mini.waitForEvent('close')
    await mini.locator('[data-mini-player-title]').click()
    await closed
    await expect
      .poll(() => orcaPage.evaluate(() => window.__store!.getState().activeBrowserTabId))
      .toBe(entry.tabId)
  } finally {
    server.close()
  }
})

test('the video bar shows chapters and the ⋯ menu, and its buttons reach main', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const opened = electronApp.waitForEvent('window', (page) =>
    page.url().includes('fleet-mini-player.html')
  )
  const state = {
    mode: 'video' as const,
    pageId: 'e2e-video',
    title: 'A long talk about mini players',
    artist: 'Forca',
    artwork: null,
    faviconUrl: null,
    site: 'youtube.com',
    space: 'Work',
    paused: false,
    ended: false,
    time: 95,
    duration: 600,
    rate: 1,
    volume: 1,
    muted: false,
    hasNext: true,
    chapters: [
      { start: 0, title: 'Intro' },
      { start: 120, title: 'The bar' },
      { start: 300, title: 'The pill' }
    ],
    captions: false,
    quality: 'hd1080',
    qualities: ['hd1080', 'hd720', 'large'],
    loop: false,
    skipSponsors: true,
    alwaysOnTop: true
  }
  await orcaPage.evaluate((next) => {
    window.api.fleet?.miniPlayer.open('video')
    window.api.fleet?.miniPlayer.update(next)
  }, state)
  const mini = await opened
  const bar = mini.locator('[data-mini-player="video"]')
  await expect(bar).toBeVisible({ timeout: 15_000 })
  await expect(bar).toContainText('A long talk about mini players')
  await expect(bar).toContainText('Work · youtube.com')
  await expect(bar.locator('[data-mini-chapter]')).toHaveCount(2)
  if (SCREENSHOTS) {
    await mini.screenshot({ path: path.join(SCREENSHOTS, 'mini-player-bar.png') })
  }

  await bar.getByRole('button', { name: 'More' }).click()
  const menu = mini.locator('[data-mini-player-menu]')
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('button', { name: '1080p' })).toHaveAttribute('aria-pressed', 'true')
  if (SCREENSHOTS) {
    await mini.screenshot({ path: path.join(SCREENSHOTS, 'mini-player-menu.png') })
  }
  // Always on top is main's own switch: off, the window drops to a normal level.
  await menu.getByRole('button', { name: 'Always on top' }).click()
  await expect
    .poll(() =>
      electronApp.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()
          .find((win) => win.webContents.getURL().includes('fleet-mini-player.html'))
          ?.isAlwaysOnTop()
      )
    )
    .toBe(false)
  await expect(menu.getByRole('button', { name: 'Always on top' })).toHaveAttribute(
    'aria-pressed',
    'false'
  )

  // Close: the window goes.
  await mini.keyboard.press('Escape')
  const closed = mini.waitForEvent('close')
  await bar.getByRole('button', { name: 'Close the mini player' }).click()
  await closed
})

test('the mini player drags, snaps to a corner, and opens there next time', async ({
  electronApp,
  orcaPage
}) => {
  await waitForSessionReady(orcaPage)
  const state = {
    mode: 'audio' as const,
    pageId: 'e2e-drag',
    title: 'A song to drag around',
    artist: 'Forca',
    artwork: null,
    faviconUrl: null,
    site: 'music.example',
    space: '',
    paused: false,
    ended: false,
    time: 10,
    duration: 200,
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
  }
  const open = async (): Promise<Page> => {
    const opened = electronApp.waitForEvent('window', (page) =>
      page.url().includes('fleet-mini-player.html')
    )
    await orcaPage.evaluate((next) => {
      window.api.fleet?.miniPlayer.open('audio')
      window.api.fleet?.miniPlayer.update(next)
    }, state)
    const mini = await opened
    await expect(mini.locator('[data-mini-player="audio"]')).toContainText(
      'A song to drag around',
      {
        timeout: 15_000
      }
    )
    return mini
  }
  const miniFacts = (): Promise<{
    bounds: { x: number; y: number; width: number; height: number }
    area: { x: number; y: number; width: number; height: number }
  } | null> =>
    electronApp.evaluate(({ BrowserWindow, screen }) => {
      const win = BrowserWindow.getAllWindows().find((w) =>
        w.webContents.getURL().includes('fleet-mini-player.html')
      )
      if (!win) {
        return null
      }
      const bounds = win.getBounds()
      return { bounds, area: screen.getDisplayMatching(bounds).workArea }
    })

  const mini = await open()
  const before = (await miniFacts())!
  // A mouse drag that starts on the title moves the player and does not open the page.
  const title = mini.locator('[data-mini-player-title]')
  const box = (await title.boundingBox())!
  await mini.mouse.move(box.x + 20, box.y + box.height / 2)
  await mini.mouse.down()
  await mini.mouse.move(box.x + 80, box.y + box.height / 2 + 30)
  await mini.mouse.up()
  await expect.poll(async () => (await miniFacts())?.bounds.x ?? 0).toBeGreaterThan(before.bounds.x)
  expect(mini.isClosed()).toBe(false)

  // Dropped near the bottom right corner, it snaps into it.
  const { bounds, area } = (await miniFacts())!
  const corner = {
    x: area.x + area.width - bounds.width - 16,
    y: area.y + area.height - bounds.height - 16
  }
  const grab = { x: bounds.x + 10, y: bounds.y + 10 }
  const drop = { x: corner.x + 10 - 50, y: corner.y + 10 - 40 }
  await mini.evaluate(
    ({ from, to }) => {
      const api = window.api.fleet!.miniPlayer
      api.drag({ phase: 'start', x: from.x, y: from.y })
      api.drag({ phase: 'move', x: to.x, y: to.y })
      api.drag({ phase: 'end', x: to.x, y: to.y })
    },
    { from: grab, to: drop }
  )
  await expect
    .poll(async () => (await miniFacts())?.bounds)
    .toEqual({
      ...corner,
      width: bounds.width,
      height: bounds.height
    })
  if (SCREENSHOTS) {
    await mini.screenshot({ path: path.join(SCREENSHOTS, 'mini-player-pill-corner.png') })
  }

  // Closed and opened again, it comes back to the same corner.
  const closed = mini.waitForEvent('close')
  await mini
    .locator('[data-mini-player="audio"]')
    .getByRole('button', { name: 'Close the mini player' })
    .click()
  await closed
  await open()
  await expect
    .poll(async () => (await miniFacts())?.bounds)
    .toEqual({
      ...corner,
      width: bounds.width,
      height: bounds.height
    })
  await orcaPage.evaluate(() => window.api.fleet?.miniPlayer.update(null))
})

test('music and podcasts get their own cards, the Focus sound shares them, and two at once stack', async ({
  orcaPage
}) => {
  const server = await serve()
  const popover = orcaPage.locator('[data-forca-focus-popover]')
  try {
    await waitForSessionReady(orcaPage)
    await orcaPage.evaluate(() =>
      window.__store!.getState().updateSettings({ experimentalAppRail: true })
    )
    const rail = orcaPage.locator('[data-now-playing-rail]')
    const stack = orcaPage.locator('[data-now-playing-stack]')
    const ducked = (): Promise<string | null> =>
      orcaPage.evaluate(() => document.documentElement.dataset.forcaFocusDucked ?? null)
    const focusSound = (): Promise<string | null> =>
      orcaPage.evaluate(() => document.documentElement.dataset.forcaFocusSound ?? null)

    // A focus session with Rain: the Focus sound has its card in the same place (2C).
    await orcaPage.locator('[data-forca-focus-pill="idle"]').click()
    await popover.locator('[data-forca-focus-mood="deep"]').click()
    await popover.locator('[data-forca-focus-sound="rain"]').click()
    await popover.locator('[data-forca-focus-begin]').click()
    await expect.poll(focusSound).toBe('rain')
    await orcaPage.keyboard.press('Escape')
    await expect(rail).toBeVisible({ timeout: 15_000 })
    await rail.hover()
    const focusCard = stack.locator('[data-now-playing-focus]')
    await expect(focusCard).toBeVisible()
    await expect(focusCard).toContainText('Rain')
    await expect(focusCard).toContainText('min left')
    await focusCard.getByRole('button', { name: 'Pause', exact: true }).click()
    await expect.poll(focusSound).toBeNull()
    await focusCard.getByRole('button', { name: 'Play', exact: true }).click()
    await expect.poll(focusSound).toBe('rain')
    await orcaPage.mouse.move(0, 0)

    // Music first, then a podcast episode: the newest sound is on top, Rain goes down.
    const openTab = (url: string): Promise<void> =>
      orcaPage.evaluate((target) => {
        const state = window.__store!.getState()
        state.createBrowserTab(state.activeWorktreeId ?? '', target, {
          browserRuntimeEnvironmentId: null
        })
      }, url)
    for (const where of ['/music', '/episode']) {
      await openTab(`${base}${where}`)
      await expect
        .poll(() => inPage(orcaPage, where, 'document.readyState').catch(() => null), {
          timeout: 20_000
        })
        .toBe('complete')
      await inPage(orcaPage, where, "document.getElementById('tone').play().then(() => true)")
      await expect
        .poll(async () =>
          (await entries(orcaPage)).some(
            (entry) =>
              !entry.paused &&
              entry.title === (where === '/music' ? 'Tone Fixture Song' : 'Episode 212')
          )
        )
        .toBe(true)
    }
    await expect.poll(ducked, { timeout: 15_000 }).toBe('true')

    await rail.hover()
    const card = stack.locator('[data-now-playing-card]')
    await expect(card).toHaveAttribute('data-now-playing-shape', 'podcast')
    await expect(card).toContainText('Episode 212')
    await expect(card).toContainText('min left')
    await expect(card.getByRole('button', { name: 'Back 15 seconds' })).toBeVisible()
    await expect(card.getByRole('button', { name: 'Forward 30 seconds' })).toBeVisible()
    await card.locator('[data-now-playing-speed]').click()
    await expect
      .poll(() => inPage(orcaPage, '/episode', "document.getElementById('tone').playbackRate"))
      .toBe(1.25)
    const peek = stack.locator('[data-now-playing-peek]')
    await expect(peek).toContainText('Tone Fixture Song')
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'now-playing-stack-podcast.png') })
    }

    // A click on the edge behind flips to the music card.
    await peek.click()
    await expect(card).toHaveAttribute('data-now-playing-shape', 'music')
    await expect(card).toContainText('Tone Fixture Song')
    if (SCREENSHOTS) {
      await orcaPage.screenshot({ path: path.join(SCREENSHOTS, 'now-playing-stack-music.png') })
    }
    await orcaPage.mouse.move(0, 0)

    // Both stop: Rain comes back up.
    await inPage(orcaPage, '/music', "document.getElementById('tone').pause()")
    await inPage(orcaPage, '/episode', "document.getElementById('tone').pause()")
    await expect.poll(ducked, { timeout: 15_000 }).toBe('false')
  } finally {
    server.close()
    if (await orcaPage.locator('[data-forca-focus-pill="focus"]').count()) {
      await orcaPage.locator('[data-forca-focus-pill="focus"]').click()
      await popover.locator('[data-forca-focus-end]').click()
    }
  }
})

test('starting a video pauses the other one, unless the setting is off', async ({ orcaPage }) => {
  const server = await serve()
  const setPauseOther = (on: boolean): Promise<void> =>
    orcaPage.evaluate((value) => {
      const settings: unknown = Reflect.get(window, '__forcaNowPlayingSettings')
      if (typeof settings !== 'function' || !('getState' in settings)) {
        throw new Error('no now playing settings store')
      }
      const getState = settings.getState
      const state: unknown = typeof getState === 'function' ? getState() : null
      if (typeof state !== 'object' || state === null || !('set' in state)) {
        throw new Error('no now playing settings state')
      }
      const set = state.set
      if (typeof set === 'function') {
        set({ pauseOtherVideo: value })
      }
    }, on)
  const paused = (where: string): Promise<unknown> =>
    inPage(orcaPage, where, "document.getElementById('v').paused")
  const playing = async (title: string): Promise<boolean> =>
    (await entries(orcaPage)).some((entry) => entry.title === title && !entry.paused)
  try {
    await waitForSessionReady(orcaPage)
    // The switch is on by default, so the first part needs no setup.
    for (const [where, title] of [
      ['/video-a', 'Video A'],
      ['/video-b', 'Video B']
    ]) {
      await orcaPage.evaluate((target) => {
        const state = window.__store!.getState()
        state.createBrowserTab(state.activeWorktreeId ?? '', target, {
          browserRuntimeEnvironmentId: null
        })
      }, `${base}${where}`)
      await expect
        .poll(() => inPage(orcaPage, where, 'document.readyState').catch(() => null), {
          timeout: 20_000
        })
        .toBe('complete')
      expect(await inPage(orcaPage, where, 'window.startVideo()')).toBe(true)
      await expect.poll(() => playing(title), { timeout: 15_000 }).toBe(true)
    }

    // B started, so A paused by itself; B plays on.
    await expect.poll(() => paused('/video-a'), { timeout: 15_000 }).toBe(true)
    expect(await paused('/video-b')).toBe(false)

    // With the setting off, both play.
    await expect
      .poll(() => orcaPage.evaluate(() => Reflect.has(window, '__forcaNowPlayingSettings')))
      .toBe(true)
    await setPauseOther(false)
    await inPage(orcaPage, '/video-a', 'window.startVideo()')
    // Why: once A has been read again after it started, any pause it would cause was already sent.
    await expect
      .poll(
        async () =>
          (await entries(orcaPage)).some(
            (entry) => entry.title === 'Video A' && !entry.paused && entry.readAt > entry.startedAt
          ),
        { timeout: 15_000 }
      )
      .toBe(true)
    expect(await paused('/video-b')).toBe(false)
    expect(await paused('/video-a')).toBe(false)
  } finally {
    await setPauseOther(true).catch(() => null)
    for (const where of ['/video-a', '/video-b']) {
      await inPage(orcaPage, where, "document.getElementById('v').pause()").catch(() => null)
    }
    server.close()
  }
})

test('leaving something that plays opens the mini player, and coming back closes it', async ({
  electronApp,
  orcaPage
}) => {
  const server = await serve()
  // Why: a headless window is never shown, so main never reports it focused. Send main's report
  // ourselves, on the same channel, to stand for "the person is looking at Forca" or not.
  const setWindowActive = (on: boolean): Promise<void> =>
    electronApp.evaluate(({ BrowserWindow }, value) => {
      for (const win of BrowserWindow.getAllWindows()) {
        if (!win.webContents.getURL().includes('fleet-mini-player.html')) {
          win.webContents.send('window:active-changed', value)
        }
      }
    }, on)
  const miniOpens = (): Promise<Page> =>
    electronApp.waitForEvent('window', (page) => page.url().includes('fleet-mini-player.html'))
  const openTab = (url: string): Promise<void> =>
    orcaPage.evaluate((target) => {
      const state = window.__store!.getState()
      state.createBrowserTab(state.activeWorktreeId ?? '', target, {
        browserRuntimeEnvironmentId: null
      })
    }, url)
  try {
    await waitForSessionReady(orcaPage)
    await setWindowActive(true)
    await openTab(`${base}/music`)
    await expect
      .poll(() => inPage(orcaPage, '/music', 'document.readyState').catch(() => null), {
        timeout: 20_000
      })
      .toBe('complete')
    await inPage(orcaPage, '/music', "document.getElementById('tone').play().then(() => true)")
    await expect
      .poll(async () =>
        (await entries(orcaPage)).some(
          (entry) => entry.title === 'Tone Fixture Song' && !entry.paused
        )
      )
      .toBe(true)
    const musicTab = await orcaPage.evaluate(() => window.__store!.getState().activeBrowserTabId)

    // Another page in front: the sound pill opens by itself.
    const opened = miniOpens()
    await openTab(`${base}/plain`)
    const mini = await opened
    await expect(mini.locator('[data-mini-player="audio"]')).toContainText('Tone Fixture Song', {
      timeout: 15_000
    })

    // Back on the music page: it closes by itself.
    const closed = mini.waitForEvent('close')
    await orcaPage.evaluate((id) => {
      if (id) {
        window.__store!.getState().setActiveBrowserTab(id)
      }
    }, musicTab)
    await closed

    // Leaving Forca for another app opens it too, and coming back closes it.
    const openedAgain = miniOpens()
    await setWindowActive(false)
    const miniAgain = await openedAgain
    await expect(miniAgain.locator('[data-mini-player="audio"]')).toBeVisible({ timeout: 15_000 })
    const closedAgain = miniAgain.waitForEvent('close')
    await setWindowActive(true)
    await closedAgain
  } finally {
    await setWindowActive(false).catch(() => null)
    await inPage(orcaPage, '/music', "document.getElementById('tone').pause()").catch(() => null)
    server.close()
  }
})
