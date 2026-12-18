// Forca fork: runs the Google Search page script (google-script.ts) on real Google results in
// Electron and reports what it found (fleet/plans/essential-sites.md, step 3, LOCAL-397).
//
// Run: npx tsx fleet/research/google/print-script.ts > /tmp/google-script.js
//      SCRIPT=/tmp/google-script.js node_modules/.bin/electron fleet/research/google/real-check.mjs
import { app, BrowserWindow, session } from 'electron'
import { readFileSync } from 'node:fs'

const QUERIES = (
  process.env.QUERIES ?? 'ergonomic keyboard|how to center a div|bucharest weather'
).split('|')
const script = readFileSync(process.env.SCRIPT, 'utf8')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
app.userAgentFallback = app.userAgentFallback
  .replace(/ Electron\/\S+/, '')
  .replace(/(\)\s+)(?:[^)\s]+\s+)*?(Chrome\/)/, '$1$2')
app.on('window-all-closed', () => {})

app.whenReady().then(async () => {
  const ses = session.fromPartition(`google-check-${process.pid}`)
  await ses.cookies.set({
    url: 'https://www.google.com',
    domain: '.google.com',
    name: 'SOCS',
    value: 'CAI',
    path: '/',
    secure: true
  })
  const win = new BrowserWindow({
    width: 1280,
    height: 900,
    show: false,
    paintWhenInitiallyHidden: true,
    webPreferences: { session: ses }
  })
  const out = []
  for (const q of QUERIES) {
    await win.loadURL(`https://www.google.com/search?q=${encodeURIComponent(q)}`).catch(() => {})
    await sleep(4000)
    if (process.env.DUMP) {
      const html = await win.webContents.executeJavaScript('document.documentElement.outerHTML')
      const { writeFileSync } = await import('node:fs')
      writeFileSync(process.env.DUMP, html)
    }
    const found = await win.webContents.executeJavaScript(script)
    const report = await win.webContents.executeJavaScript(`(() => {
      const boxes = [...document.querySelectorAll('[data-forca-g-result]')]
      const titles = boxes.map((b) => b.querySelector('h3')?.textContent?.slice(0, 50))
      const xs = document.querySelectorAll('[data-forca-g-x]').length
      const logs = []
      const orig = console.log
      console.log = (l) => logs.push(l)
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true, cancelable: true }))
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true, cancelable: true }))
      const focused = document.querySelector('[data-forca-g-focus] h3')?.textContent?.slice(0, 50)
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }))
      console.log = orig
      const nested = boxes.filter((b) => boxes.some((o) => o !== b && o.contains(b))).length
      const search = document.getElementById('search')
      const shape = {
        search: Boolean(search),
        rso: Boolean(document.getElementById('rso')),
        h3: document.querySelectorAll('h3').length,
        h3InSearch: search ? search.querySelectorAll('h3').length : -1,
        aH3: search ? search.querySelectorAll('a:has(h3)').length : -1,
        h3A: search ? search.querySelectorAll('h3 a').length : -1,
        roleHeading: search ? search.querySelectorAll('[role=heading]').length : -1
      }
      return { shape, url: location.pathname + location.search.slice(0, 30), titles, xs, focused, nested, logs }
    })()`)
    out.push({ q, found, ...report })
  }
  console.log(JSON.stringify(out, null, 2))
  app.exit(0)
})
