// Forca fork: can Forca add speculation rules to any page, even one with a strict
// Content-Security-Policy, so a link is fetched on mouse press (fleet/plans/essential-sites.md,
// step 2, LOCAL-396)?
//
// Run: node_modules/.bin/electron fleet/research/site-speed/press-check.mjs
// For each way of adding the rules and each page (with and without a CSP), it presses the mouse on
// a link without letting go, and reports whether Chromium fetched the link early
// (a request with `Sec-Purpose: prefetch`).
import { app, BrowserWindow, session } from 'electron'
import http from 'node:http'

const RULES = {
  prefetch: [{ source: 'document', where: { href_matches: '/*' }, eagerness: 'conservative' }]
}
const INSERT_JS = `(() => {
  const s = document.createElement('script')
  s.type = 'speculationrules'
  s.textContent = ${JSON.stringify(JSON.stringify(RULES))}
  document.head.append(s)
  return HTMLScriptElement.supports ? HTMLScriptElement.supports('speculationrules') : 'n/a'
})()`

const log = []
let rulesBase = ''
function page(target) {
  return `<html><head></head><body style="margin:0"><a id="go" href="/${target}" style="display:block;width:400px;height:200px;background:#ccc">go</a></body></html>`
}
const server = http.createServer((req, res) => {
  const path = req.url.split('?')[0]
  log.push({ path, purpose: req.headers['sec-purpose'] ?? null })
  if (path === '/rules.json') {
    res.writeHead(200, {
      'content-type': 'application/speculationrules+json',
      'access-control-allow-origin': '*'
    })
    return res.end(JSON.stringify(RULES))
  }
  const csp = path.startsWith('/csp')
  const headers = { 'content-type': 'text/html' }
  if (csp) {
    headers['content-security-policy'] = "script-src 'self'; object-src 'none'"
  }
  res.writeHead(200, headers)
  res.end(path.includes('target') ? '<p>target</p>' : page(`target-${path.slice(1)}`))
})
// A second server on another port stands in for a Forca-owned rules address (cross-origin).
const rulesServer = http.createServer((req, res) => server.emit('request', req, res))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
app.on('window-all-closed', () => {})

app.whenReady().then(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  await new Promise((r) => rulesServer.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  rulesBase = `http://127.0.0.1:${rulesServer.address().port}`
  const results = []
  const ways = ['main-world', 'isolated-world', 'header', 'csp-keyword']
  let n = 0
  for (const way of ways) {
    for (const kind of ['plain', 'csp']) {
      const partition = `press-${process.pid}-${n++}`
      const ses = session.fromPartition(partition)
      if (way === 'csp-keyword') {
        // Allow inline speculation rules (and nothing else) in the page's own policy.
        ses.webRequest.onHeadersReceived((details, callback) => {
          const headers = { ...details.responseHeaders }
          for (const name of Object.keys(headers)) {
            if (name.toLowerCase() === 'content-security-policy') {
              headers[name] = headers[name].map((policy) =>
                policy.replace(/(script-src[^;]*)/, "$1 'inline-speculation-rules'")
              )
            }
          }
          callback({ responseHeaders: headers })
        })
      }
      if (way === 'header') {
        ses.webRequest.onHeadersReceived((details, callback) => {
          const headers = { ...details.responseHeaders }
          if (details.resourceType === 'mainFrame') {
            headers['Speculation-Rules'] = [`"${rulesBase}/rules.json"`]
          }
          callback({ responseHeaders: headers })
        })
      }
      const win = new BrowserWindow({
        width: 800,
        height: 600,
        show: false,
        paintWhenInitiallyHidden: true,
        webPreferences: { session: ses, backgroundThrottling: false }
      })
      const path = `/${kind === 'csp' ? 'csp' : 'plain'}-${way}`
      await win.loadURL(`${base}${path}`)
      let supports = null
      if (way === 'main-world' || way === 'csp-keyword') {
        supports = await win.webContents.executeJavaScript(INSERT_JS).catch((e) => String(e))
      } else if (way === 'isolated-world') {
        supports = await win.webContents
          .executeJavaScriptInIsolatedWorld(1999, [{ code: INSERT_JS }])
          .catch((e) => String(e))
      }
      await sleep(300)
      const before = log.length
      win.webContents.sendInputEvent({ type: 'mouseMove', x: 100, y: 100 })
      win.webContents.sendInputEvent({ type: 'mouseDown', x: 100, y: 100, button: 'left', clickCount: 1 })
      await sleep(600)
      const early = log.slice(before).filter((r) => r.path.includes('target'))
      const rulesFetched = log.filter((r) => r.path === '/rules.json').length
      results.push({ way, kind, supports, rulesFetched, earlyFetch: early.map((r) => r.purpose) })
      win.destroy()
    }
  }
  console.log(JSON.stringify(results, null, 2))
  app.exit(0)
})
