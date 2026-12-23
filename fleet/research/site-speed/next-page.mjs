// Forca fork: does a full prerender on hover beat today's early fetch on hover (fleet/plans/
// essential-sites.md, step 8)? Opens a real Wikipedia article, holds the pointer on a link, clicks,
// and times how long the next article takes to show its largest piece (LCP), from the click.
// Modes: none (no rules), prefetch (today: fetch after a short hover), prerender (render it all).
//
// Run: node_modules/.bin/electron fleet/research/site-speed/next-page.mjs
import { app, BrowserWindow, session } from 'electron'

const START = 'https://en.wikipedia.org/wiki/Octopus'
const MODES = ['prefetch', 'prerender', 'prerender-list']
const RUNS = 4
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const rules = (kind) => ({
  [kind]: [
    {
      source: 'document',
      where: { and: [{ href_matches: '/wiki/*' }, { not: { href_matches: '/wiki/*:*' } }] },
      eagerness: 'moderate'
    }
  ]
})

// In the next page: when its largest piece showed, on the wall clock, counted from activation for
// a prerendered page (it may have painted before the click).
const MEASURE = `new Promise((resolve) => {
  let lcp = 0
  new PerformanceObserver((list) => { for (const e of list.getEntries()) lcp = e.startTime })
    .observe({ type: 'largest-contentful-paint', buffered: true })
  setTimeout(() => {
    const nav = performance.getEntriesByType('navigation')[0]
    const activation = nav.activationStart || 0
    resolve({ wall: performance.timeOrigin + Math.max(lcp, activation), prerendered: activation > 0, url: location.pathname })
  }, 1500)
})`

app.on('window-all-closed', () => {})
app.whenReady().then(async () => {
  const results = []
  for (let run = 0; run < RUNS; run++) {
    for (const mode of MODES) {
      const ses = session.fromPartition(`next-${process.pid}-${run}-${mode}`)
      const win = new BrowserWindow({
        x: 0,
        y: 0,
        width: 1100,
        height: 800,
        show: false,
        webPreferences: { session: ses, backgroundThrottling: false, offscreen: true }
      })
      // Offscreen: renders and paints without a window on the screen.
      win.webContents.setFrameRate(60)
      await win.loadURL(START)
      await sleep(1500)
      if (mode === 'prefetch' || mode === 'prerender') {
        await win.webContents.executeJavaScript(`(() => {
          const s = document.createElement('script'); s.type = 'speculationrules'
          s.textContent = ${JSON.stringify(JSON.stringify(rules(mode)))}; document.head.append(s) })()`)
      }
      // The run-th plain article link in the text, scrolled into view.
      const box = await win.webContents.executeJavaScript(`(() => {
        const links = [...document.querySelectorAll('#mw-content-text p a[href*="/wiki/"]')]
          .filter((a) => a.host === location.host && !a.pathname.includes(':'))
        const a = links[${run} * 3 + 2]
        a.scrollIntoView({ block: 'center' })
        const r = a.getBoundingClientRect()
        return { x: Math.round(r.x + Math.min(r.width / 2, 20)), y: Math.round(r.y + r.height / 2), href: a.pathname }
      })()`)
      if (mode === 'prerender-list') {
        // A direct prerender of this one link, as Forca would ask after a hover.
        await win.webContents.executeJavaScript(`(() => {
          const s = document.createElement('script'); s.type = 'speculationrules'
          s.textContent = JSON.stringify({ prerender: [{ source: 'list', urls: [location.origin + ${JSON.stringify(box.href)}] }] })
          document.head.append(s) })()`)
        await sleep(1500)
      }
      await sleep(300)
      win.webContents.sendInputEvent({ type: 'mouseMove', x: box.x, y: box.y })
      await sleep(700)
      const t0 = Date.now()
      win.webContents.sendInputEvent({
        type: 'mouseDown',
        x: box.x,
        y: box.y,
        button: 'left',
        clickCount: 1
      })
      win.webContents.sendInputEvent({
        type: 'mouseUp',
        x: box.x,
        y: box.y,
        button: 'left',
        clickCount: 1
      })
      await new Promise((r) => {
        const done = () => r()
        win.webContents.once('did-navigate', done)
        setTimeout(done, 8000)
      })
      await sleep(200)
      const m = await win.webContents
        .executeJavaScript(MEASURE)
        .catch((e) => ({ error: String(e) }))
      results.push({
        mode,
        run,
        link: box.href,
        ms: m.wall ? Math.round(m.wall - t0) : null,
        prerendered: m.prerendered
      })
      win.destroy()
    }
  }
  console.log(JSON.stringify(results))
  const by = {}
  for (const r of results) {
    ;(by[r.mode] ??= []).push(r.ms)
  }
  for (const [mode, list] of Object.entries(by)) {
    const sorted = [...list].filter((n) => n !== null).sort((a, b) => a - b)
    console.log(mode, 'median', sorted[Math.floor(sorted.length / 2)], 'all', list.join(' '))
  }
  app.exit(0)
})
