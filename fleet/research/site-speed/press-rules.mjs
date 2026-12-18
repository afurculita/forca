// Forca fork: which speculation-rules patterns cover which links (LOCAL-396). Presses the mouse on
// each test link (without letting go) under each rule set and reports which links were fetched early.
//
// Run: node_modules/.bin/electron fleet/research/site-speed/press-rules.mjs
import { app, BrowserWindow, session } from 'electron'
import http from 'node:http'
import { readFileSync } from 'node:fs'

const RISKY = ['/*logout*', '/*delete*', '/vote*']
const VARIANTS = {
  slash: [{ href_matches: '/*' }],
  'slash-query-hash': [{ href_matches: '/*\\?*#*' }],
  'slash-query-hash-minus-risky': [
    { href_matches: '/*\\?*#*' },
    { not: { href_matches: RISKY.map((p) => `${p}\\?*#*`) } },
    { not: { selector_matches: '[download]' } }
  ]
}
const LINKS = [
  '/target-plain',
  '/target-query?x=1',
  '/account/logout',
  '/vote?id=1&how=up',
  '/file.zip'
]

const log = []
const server = http.createServer((req, res) => {
  log.push({ path: req.url, purpose: req.headers['sec-purpose'] ?? null })
  res.writeHead(200, { 'content-type': 'text/html' })
  if (req.url.startsWith('/page')) {
    const links = LINKS.map(
      (href, i) =>
        `<a href="${href}"${href.endsWith('.zip') ? ' download' : ''} style="position:absolute;left:0;top:${i * 100}px;width:300px;height:90px;background:#ccc">${href}</a>`
    ).join('')
    return res.end(`<html><head></head><body style="margin:0">${links}</body></html>`)
  }
  res.end('<p>ok</p>')
})

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
app.on('window-all-closed', () => {})
app.whenReady().then(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  const results = {}
  let n = 0
  // RULES_CODE_FILE: the exact script Forca makes (speculationRulesScript), checked as "forca".
  const forcaCode = process.env.RULES_CODE_FILE
    ? readFileSync(process.env.RULES_CODE_FILE, 'utf8')
    : null
  const variants = forcaCode ? { forca: null } : VARIANTS
  for (const [name, and] of Object.entries(variants)) {
    results[name] = {}
    for (const [i, href] of LINKS.entries()) {
      const ses = session.fromPartition(`rules-${process.pid}-${n++}`)
      const win = new BrowserWindow({
        width: 600,
        height: 600,
        show: false,
        paintWhenInitiallyHidden: true,
        webPreferences: { session: ses, backgroundThrottling: false }
      })
      await win.loadURL(`${base}/page`)
      const rules = {
        prefetch: [{ source: 'document', where: { and }, eagerness: 'conservative' }]
      }
      await win.webContents.executeJavaScriptInIsolatedWorld(4741, [
        {
          code:
            forcaCode ??
            `(() => { const s = document.createElement('script'); s.type = 'speculationrules'; s.textContent = ${JSON.stringify(JSON.stringify(rules))}; document.head.append(s) })()`
        }
      ])
      await sleep(200)
      const before = log.length
      const y = i * 100 + 40
      win.webContents.sendInputEvent({ type: 'mouseMove', x: 50, y })
      win.webContents.sendInputEvent({ type: 'mouseDown', x: 50, y, button: 'left', clickCount: 1 })
      await sleep(500)
      results[name][href] = log.slice(before).some((r) => r.purpose?.includes('prefetch'))
      win.destroy()
    }
  }
  console.log(JSON.stringify(results, null, 2))
  app.exit(0)
})
