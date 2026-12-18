// Forca fork: which hosts each essential site loads from in its first seconds, to pick the hosts
// Forca preconnects (fleet/plans/essential-sites.md, step 2, LOCAL-396).
//
// Run: node_modules/.bin/electron fleet/research/site-speed/origins.mjs
// Prints, per site, the origins of requests that started in the first 3 s, with request counts.
import { app, BrowserWindow, session } from 'electron'
import { SITES, CONSENT_COOKIES } from './sites.mjs'

const WINDOW_MS = 3000
app.userAgentFallback = app.userAgentFallback
  .replace(/ Electron\/\S+/, '')
  .replace(/(\)\s+)(?:[^)\s]+\s+)*?(Chrome\/)/, '$1$2')

// Each site gets its own window; closing the last one must not quit the app.
app.on('window-all-closed', () => {})

app.whenReady().then(async () => {
  for (const [index, site] of SITES.entries()) {
    const ses = session.fromPartition(`origins-${process.pid}-${index}`)
    for (const c of CONSENT_COOKIES) {
      await ses.cookies.set({ ...c, path: '/', secure: true })
    }
    const counts = new Map()
    let start = 0
    ses.webRequest.onBeforeRequest((details, callback) => {
      if (start && Date.now() - start <= WINDOW_MS && details.url.startsWith('https://')) {
        const origin = new URL(details.url).origin
        counts.set(origin, (counts.get(origin) ?? 0) + 1)
      }
      callback({})
    })
    const win = new BrowserWindow({ show: false, webPreferences: { session: ses } })
    start = Date.now()
    win.loadURL(site.url).catch(() => {})
    await new Promise((r) => setTimeout(r, WINDOW_MS + 500))
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
    console.log(`${site.key}: ${top.map(([o, n]) => `${o.replace('https://', '')} ${n}`).join(', ')}`)
    win.destroy()
  }
  app.exit(0)
})
