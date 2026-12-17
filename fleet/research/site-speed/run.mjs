// Forca fork: load speed of the essential sites in Forca's engine and in Chrome
// (fleet/plans/essential-sites.md, step 1, LOCAL-395).
//
// Run: node_modules/.bin/electron fleet/research/site-speed/run.mjs [--runs=3] [--sites=google,x]
//
// Electron runs this file as its main process, with Forca's Chromium switches and user agent, and
// loads each site in a <webview> like a Forca tab. It drives Google Chrome through playwright-core
// from the same process, taking turns site by site, so both see the same network and CPU load.
// Per run and site: Forca cold (new in-memory partition), Chrome cold (new context), Forca warm
// (same partition again), Chrome warm, and Forca cold after session.preconnect().
// It also checks the back-forward cache and speculation rules on a local page in both browsers.
// Results: fleet/research/site-speed/results/<time>.json, and a summary printed at the end.
import { app, BrowserWindow, session } from 'electron'
import http from 'node:http'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { SITES, CONSENT_COOKIES, METRICS_JS } from './sites.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const arg = (name, fallback) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback
const RUNS = Number(arg('runs', '3'))
const ONLY = arg('sites', '')
const SITE_LIST = ONLY ? SITES.filter((s) => ONLY.split(',').includes(s.key)) : SITES
const LOAD_TIMEOUT_MS = 30_000
// Time after the load event for late paints (LCP) to land.
const SETTLE_MS = 2500

// Same as src/main/startup/chromium-policy/disabled-chromium-features.ts and configure-process.ts.
app.commandLine.appendSwitch(
  'disable-features',
  'IntensiveWakeUpThrottling,FedCm,DirectSockets,DirectSocketsInSharedWorkers,DirectSocketsInServiceWorkers'
)
app.commandLine.appendSwitch('enable-features', 'EarlyEstablishGpuChannel,EstablishGpuChannelAsync')
// Same as src/main/browser/identity/browser-process-user-agent.ts: no Electron or app token.
app.userAgentFallback = app.userAgentFallback
  .replace(/ Electron\/\S+/, '')
  .replace(/(\)\s+)(?:[^)\s]+\s+)*?(Chrome\/)/, '$1$2')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let partitionCount = 0

async function newGuest(win, partition) {
  const attached = new Promise((resolve) =>
    win.webContents.once('did-attach-webview', (_e, wc) => resolve(wc))
  )
  await win.webContents.executeJavaScript(`(() => {
    document.body.innerHTML = ''
    const w = document.createElement('webview')
    w.setAttribute('partition', ${JSON.stringify(partition)})
    w.setAttribute('src', 'about:blank')
    w.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'
    document.body.appendChild(w)
  })()`)
  const wc = await attached
  wc.on('will-prevent-unload', (e) => e.preventDefault())
  wc.setWindowOpenHandler(() => ({ action: 'deny' }))
  return wc
}

async function freshPartition() {
  const partition = `site-speed-${process.pid}-${partitionCount++}`
  const ses = session.fromPartition(partition)
  for (const c of CONSENT_COOKIES) {
    await ses.cookies.set({ ...c, path: '/', secure: true })
  }
  return { partition, ses }
}

async function visitElectron(wc, url) {
  const t0 = Date.now()
  const loaded = new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), LOAD_TIMEOUT_MS)
    wc.once('did-finish-load', () => {
      clearTimeout(timer)
      resolve(true)
    })
  })
  wc.loadURL(url).catch(() => {})
  const ok = await loaded
  await sleep(SETTLE_MS)
  try {
    return { ...(await wc.executeJavaScript(METRICS_JS, true)), ok, wall: Date.now() - t0 }
  } catch (error) {
    return { ok: false, error: String(error), wall: Date.now() - t0 }
  }
}

async function visitChrome(page, url) {
  const t0 = Date.now()
  let ok = true
  try {
    await page.goto(url, { waitUntil: 'load', timeout: LOAD_TIMEOUT_MS })
  } catch {
    ok = false
  }
  await sleep(SETTLE_MS)
  try {
    return { ...(await page.evaluate(METRICS_JS)), ok, wall: Date.now() - t0 }
  } catch (error) {
    return { ok: false, error: String(error), wall: Date.now() - t0 }
  }
}

async function newChromeContext(browser, userAgent) {
  const context = await browser.newContext({ userAgent, viewport: { width: 1280, height: 860 } })
  await context.addCookies(
    CONSENT_COOKIES.map((c) => ({ ...c, url: undefined, path: '/', secure: true }))
  )
  const page = await context.newPage()
  page.on('dialog', (d) => d.dismiss().catch(() => {}))
  return { context, page }
}

// A local page for the two engine checks. Logs each request with its Sec-Purpose header, which
// says whether Chromium fetched it as a prefetch or prerender.
function startCheckServer() {
  const log = []
  const pages = {
    '/a': `<p>A</p><script>window.__mark = 1; addEventListener('pageshow', (e) => { window.__persisted = e.persisted })</script>`,
    '/b': '<p>B</p>',
    '/spec': `<a id="go" href="/target">go</a><script type="speculationrules">{"prerender":[{"source":"list","urls":["/target"]}]}</script>`,
    '/target': `<p>target</p><script>window.__wasPrerendering = document.prerendering</script>`
  }
  const server = http.createServer((req, res) => {
    const path = req.url.split('?')[0]
    log.push({ path, purpose: req.headers['sec-purpose'] ?? null })
    res.writeHead(pages[path] ? 200 : 404, { 'content-type': 'text/html' })
    res.end(pages[path] ?? 'not found')
  })
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () =>
      resolve({ server, log, base: `http://127.0.0.1:${server.address().port}` })
    )
  )
}

// Back-forward cache: go A → B → back. A page served from the cache keeps window.__mark and
// fires pageshow with persisted = true.
// Speculation rules: /spec asks Chromium to prerender /target; the click should activate it.
async function engineChecks(check, nav) {
  const out = {}
  await nav.go(`${check.base}/a?bf`)
  await nav.go(`${check.base}/b?bf`)
  const beforeBack = check.log.length
  await nav.back()
  await sleep(1000)
  out.backForwardCache = {
    ...(await nav.eval(
      `({ url: location.pathname, kept: window.__mark === 1, persisted: window.__persisted === true })`
    )),
    // A page restored from the back-forward cache is not fetched again.
    refetched: check.log.slice(beforeBack).some((r) => r.path === '/a')
  }
  const before = check.log.length
  await nav.go(`${check.base}/spec`)
  await sleep(2000)
  await nav.eval(`document.getElementById('go').click()`)
  await sleep(1500)
  out.speculationRules = {
    ...(await nav.eval(`({
      url: location.pathname,
      activationStart: performance.getEntriesByType('navigation')[0]?.activationStart ?? null,
      deliveryType: performance.getEntriesByType('navigation')[0]?.deliveryType ?? null,
      wasPrerendering: window.__wasPrerendering === true
    })`)),
    requests: check.log.slice(before).filter((r) => r.path === '/target')
  }
  return out
}

const median = (values) => {
  const v = values.filter((x) => typeof x === 'number').sort((a, b) => a - b)
  return v.length ? Math.round(v[Math.floor((v.length - 1) / 2)]) : null
}

function summarize(results) {
  const kinds = ['forca-cold', 'chrome-cold', 'forca-warm', 'chrome-warm', 'forca-preconnect']
  const metrics = ['ttfb', 'fcp', 'lcp', 'load']
  const rows = []
  for (const site of SITE_LIST) {
    const row = { site: site.key }
    for (const kind of kinds) {
      // A load that ended on Google's "unusual traffic" page measures the wrong page.
      const samples = results.loads.filter(
        (l) => l.site === site.key && l.kind === kind && !String(l.url ?? '').includes('/sorry/')
      )
      row[`${kind}.n`] = samples.length
      for (const m of metrics) row[`${kind}.${m}`] = median(samples.map((s) => s[m]))
      row[`${kind}.kb`] = median(samples.map((s) => s.kb))
    }
    rows.push(row)
  }
  return rows
}

app.whenReady().then(async () => {
  const results = {
    at: new Date().toISOString(),
    electron: process.versions.electron,
    electronChrome: process.versions.chrome,
    userAgent: app.userAgentFallback,
    runs: RUNS,
    loads: []
  }
  const win = new BrowserWindow({
    width: 1280,
    height: 900,
    show: process.argv.includes('--show'),
    paintWhenInitiallyHidden: true,
    webPreferences: { webviewTag: true, backgroundThrottling: false }
  })
  await win.loadURL('data:text/html,<body style="margin:0"></body>')

  // Headless Chrome gets Google's "unusual traffic" page, so Chrome runs with a real window,
  // placed off screen and kept awake while hidden.
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: false,
    // Google also shows "unusual traffic" to a browser that says it is automated.
    ignoreDefaultArgs: ['--enable-automation'],
    args: [
      '--disable-blink-features=AutomationControlled',
      '--window-position=-3000,-3000',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding'
    ]
  })
  results.chrome = browser.version()
  const probe = await browser.newPage()
  const chromeUserAgent = await probe.evaluate('navigator.userAgent')
  await probe.close()
  results.chromeUserAgent = chromeUserAgent

  const record = (site, kind, run, metrics) => {
    results.loads.push({ site: site.key, kind, run, ...metrics })
    const t = (x) => (typeof x === 'number' ? `${Math.round(x)}` : '-')
    console.log(
      `${site.key.padEnd(14)} ${kind.padEnd(17)} run ${run}  ttfb ${t(metrics.ttfb)}  fcp ${t(metrics.fcp)}  lcp ${t(metrics.lcp)}  load ${t(metrics.load)}  ${metrics.kb ?? '-'} KB  ${metrics.ok ? '' : 'NOT OK'}`
    )
  }

  for (let run = 1; run <= RUNS; run++) {
    for (const site of SITE_LIST) {
      const cold = await freshPartition()
      const wc = await newGuest(win, cold.partition)
      const chromeSide = await newChromeContext(browser, chromeUserAgent)

      record(site, 'forca-cold', run, await visitElectron(wc, site.url))
      record(site, 'chrome-cold', run, await visitChrome(chromeSide.page, site.url))
      await visitElectron(wc, 'about:blank')
      record(site, 'forca-warm', run, await visitElectron(wc, site.url))
      await visitChrome(chromeSide.page, 'about:blank')
      record(site, 'chrome-warm', run, await visitChrome(chromeSide.page, site.url))
      await chromeSide.context.close()

      const pre = await freshPartition()
      const preWc = await newGuest(win, pre.partition)
      pre.ses.preconnect({ url: new URL(site.url).origin, numSockets: 2 })
      await sleep(500)
      record(site, 'forca-preconnect', run, await visitElectron(preWc, site.url))
      await visitElectron(preWc, 'about:blank')
    }
  }

  const check = await startCheckServer()
  const checkWc = await newGuest(win, (await freshPartition()).partition)
  results.checks = {
    forca: await engineChecks(check, {
      go: (url) => visitElectron(checkWc, url),
      back: async () => checkWc.navigationHistory.goBack(),
      eval: (js) => checkWc.executeJavaScript(js, true)
    })
  }
  const chromeCheck = await newChromeContext(browser, chromeUserAgent)
  results.checks.chrome = await engineChecks(check, {
    go: (url) => chromeCheck.page.goto(url, { waitUntil: 'load' }),
    back: () => chromeCheck.page.goBack({ waitUntil: 'load' }).catch(() => {}),
    eval: (js) => chromeCheck.page.evaluate(js)
  })
  check.server.close()
  await browser.close()

  results.summary = summarize(results)
  const dir = join(HERE, 'results')
  mkdirSync(dir, { recursive: true })
  const file = join(dir, `${results.at.replace(/[:.]/g, '-')}.json`)
  writeFileSync(file, JSON.stringify(results, null, 2))
  console.log('\nChecks:', JSON.stringify(results.checks, null, 2))
  console.table(
    results.summary.map((r) => ({
      site: r.site,
      'forca cold lcp': r['forca-cold.lcp'],
      'chrome cold lcp': r['chrome-cold.lcp'],
      'forca warm lcp': r['forca-warm.lcp'],
      'chrome warm lcp': r['chrome-warm.lcp'],
      'forca cold ttfb': r['forca-cold.ttfb'],
      'preconnect ttfb': r['forca-preconnect.ttfb'],
      'chrome cold ttfb': r['chrome-cold.ttfb']
    }))
  )
  console.log(`\nSaved ${file}`)
  app.exit(0)
})
