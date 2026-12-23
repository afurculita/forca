// Forca fork: the essential sites measured in the running Forca (fleet/plans/essential-sites.md,
// FOR-421): the person's own profile, signed in, ad blocker on. Each run opens a hidden tab with
// `orca tab create` (never shown), reads the page's timings over the DevTools port, loads the same
// address again in that tab (warm), then closes it. A hidden tab gets a 1280x800 screen through
// DevTools so it lays out, but it never paints: first and largest paint stay empty here. Nothing is written to the profile.
// Run: node fleet/research/site-speed/forca-live.mjs [--runs=3] [--sites=google,x]
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { SITES, METRICS_JS } from './sites.mjs'

const arg = (name, fallback) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback
const RUNS = Number(arg('runs', '3'))
const ONLY = arg('sites', '')
const SITE_LIST = ONLY ? SITES.filter((s) => ONLY.split(',').includes(s.key)) : SITES
const SETTLE_MS = 2500
const LOAD_TIMEOUT_MS = 30_000
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const port = readFileSync(
  join(homedir(), 'Library/Application Support/orca/DevToolsActivePort'),
  'utf8'
).split('\n')[0]

// Extra facts per load: was a new connection opened, and could the page paint at all.
const EXTRA_JS = `(() => {
  const nav = performance.getEntriesByType('navigation')[0] || {}
  return {
    newConnection: nav.connectEnd > nav.connectStart,
    connectMs: Math.round(nav.connectEnd - nav.connectStart),
    dnsMs: Math.round(nav.domainLookupEnd - nav.domainLookupStart),
    visible: document.visibilityState,
    width: innerWidth
  }
})()`

async function targets() {
  return (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
}

function connect(url) {
  const ws = new WebSocket(url)
  let id = 0
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const n = ++id
      const onMessage = (m) => {
        const d = JSON.parse(m.data)
        if (d.id === n) {
          ws.removeEventListener('message', onMessage)
          resolve(d.result)
        }
      }
      ws.addEventListener('message', onMessage)
      ws.send(JSON.stringify({ id: n, method, params }))
    })
  const evaluate = async (expression) =>
    (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }))
      ?.result?.value
  return new Promise((resolve) =>
    ws.addEventListener('open', () => resolve({ ws, send, evaluate }))
  )
}

async function renderer() {
  const page = (await targets()).find((t) => t.url.includes('renderer/index.html'))
  return connect(page.webSocketDebuggerUrl)
}

async function waitLoaded(evaluate) {
  const until = Date.now() + LOAD_TIMEOUT_MS
  while (Date.now() < until) {
    if ((await evaluate('document.readyState')) === 'complete') {
      return true
    }
    await sleep(200)
  }
  return false
}

async function measure(evaluate) {
  const loaded = await waitLoaded(evaluate)
  await sleep(SETTLE_MS)
  return { loaded, ...(await evaluate(METRICS_JS)), ...(await evaluate(EXTRA_JS)) }
}

// Blocked requests, by guest id, as the ad blocker reports them to the window.
const COUNTS_JS = `(() => {
  if (!window.__forcaSpeedCounts) {
    window.__forcaSpeedCounts = {}
    window.api.fleet.adblock.onCount((c) => Object.assign(window.__forcaSpeedCounts, c))
  }
  return window.__forcaSpeedCounts
})()`

async function runSite(site, win, run) {
  const before = new Set((await targets()).map((t) => t.id))
  const countsBefore = { ...(await win.evaluate(COUNTS_JS)) }
  const created = JSON.parse(
    execFileSync('orca', ['tab', 'create', '--url', 'about:blank', '--json'], { encoding: 'utf8' })
  )
  const pageId = created.result.browserPageId
  let guest = null
  for (let i = 0; i < 100 && !guest; i++) {
    guest = (await targets()).find((t) => t.type === 'webview' && !before.has(t.id))
    if (!guest) {
      await sleep(100)
    }
  }
  const result = { site: site.key, run }
  try {
    if (!guest) {
      return { ...result, error: 'no guest' }
    }
    const tab = await connect(guest.webSocketDebuggerUrl)
    // A hidden tab has no width, so it never lays out or paints; give it a laptop-sized screen.
    await tab.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 2,
      mobile: false
    })
    await tab.send('Page.enable')
    await tab.send('Page.navigate', { url: site.url })
    await sleep(500)
    result.first = await measure(tab.evaluate)
    const countsAfter = await win.evaluate(COUNTS_JS)
    result.blocked = Object.entries(countsAfter)
      .filter(([id, n]) => !(id in countsBefore) || countsBefore[id] !== n)
      .reduce((sum, [id, n]) => sum + n - (countsBefore[id] ?? 0), 0)
    await tab.send('Page.navigate', { url: site.url })
    await sleep(500)
    result.warm = await measure(tab.evaluate)
    tab.ws.close()
  } finally {
    execFileSync('orca', ['tab', 'close', '--page', pageId])
  }
  return result
}

const win = await renderer()
const dir = join(import.meta.dirname, 'results')
mkdirSync(dir, { recursive: true })
const file = join(dir, `forca-live-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
const results = []
for (let run = 1; run <= RUNS; run++) {
  for (const site of SITE_LIST) {
    const r = await runSite(site, win, run).catch((error) => ({
      site: site.key,
      run,
      error: String(error)
    }))
    console.log(JSON.stringify(r))
    results.push(r)
    // Saved after each site, so a Forca restart mid-run keeps what was measured.
    writeFileSync(file, JSON.stringify(results, null, 2))
    await sleep(1500)
  }
}
win.ws.close()
