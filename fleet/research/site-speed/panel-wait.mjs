// Forca fork: how long Forca's own tools wait on YouTube and Wikipedia (fleet/plans/
// essential-sites.md, step 8). Times the video panel's two page reads (info, then the transcript
// from YouTube's own transcript panel) on real watch pages, and a Wikipedia link peek (the REST
// summary the peek card asks for), cold and repeated.
//
// Run: npx tsx /tmp/build-yt-scripts.ts > /tmp/yt-scripts.json
//      node_modules/.bin/electron fleet/research/site-speed/panel-wait.mjs /tmp/yt-scripts.json
import { app, BrowserWindow, session } from 'electron'
import { readFileSync } from 'node:fs'

const raw = JSON.parse(readFileSync(process.argv.at(-1), 'utf8'))
// A tsx build names functions with __name, which the page lacks.
const scripts = Object.fromEntries(
  Object.entries(raw).map(([k, v]) => [k, `(() => { var __name = (f) => f; return ${v} })()`])
)
const VIDEOS = ['aircAruvnKk', 'kCc8FmEb1nY', 'wjZofJX0v4M']
const TITLES = ['Cephalopod', 'Cuttlefish', 'Squid', 'Nautilus', 'Mollusca']
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

app.on('window-all-closed', () => {})
app.whenReady().then(async () => {
  const out = { info: [], transcript: [], lines: [], peekCold: [], peekAgain: [] }
  for (const id of VIDEOS) {
    const ses = session.fromPartition(`panel-${process.pid}-${id}`)
    await ses.cookies.set({
      url: 'https://www.youtube.com',
      name: 'SOCS',
      value: 'CAI',
      domain: '.youtube.com',
      secure: true
    })
    const win = new BrowserWindow({
      width: 1280,
      height: 860,
      show: false,
      webPreferences: { session: ses, offscreen: true, autoplayPolicy: 'no-user-gesture-required' }
    })
    win.webContents.setAudioMuted(true)
    await win.loadURL(`https://www.youtube.com/watch?v=${id}`).catch(() => {})
    await sleep(5000)
    let t = Date.now()
    await win.webContents.executeJavaScript(scripts.VIDEO_INFO_SCRIPT).catch(() => null)
    out.info.push(Date.now() - t)
    t = Date.now()
    const tr = await Promise.race([
      win.webContents.executeJavaScript(scripts.VIDEO_TRANSCRIPT_SCRIPT).catch(() => null),
      sleep(20000).then(() => 'timeout')
    ])
    out.transcript.push(Date.now() - t)
    out.lines.push(
      Array.isArray(tr)
        ? tr.length
        : Array.isArray(tr?.lines)
          ? tr.lines.length
          : String(tr).slice(0, 30)
    )
    win.destroy()
  }
  const wses = session.fromPartition(`peek-${process.pid}`)
  const wiki = new BrowserWindow({
    show: false,
    webPreferences: { session: wses, offscreen: true }
  })
  await wiki.loadURL('https://en.wikipedia.org/wiki/Octopus')
  for (const round of ['peekCold', 'peekAgain']) {
    for (const title of TITLES) {
      const ms = await wiki.webContents.executeJavaScript(`(async () => {
        const t = performance.now()
        const r = await fetch('/api/rest_v1/page/summary/${title}')
        await r.json()
        return Math.round(performance.now() - t)
      })()`)
      out[round].push(ms)
    }
  }
  console.log(JSON.stringify(out))
  app.exit(0)
})
