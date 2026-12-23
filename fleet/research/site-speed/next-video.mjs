// Forca fork: can a prerender make YouTube's next video start sooner (fleet/plans/essential-sites.md,
// step 8)? Opens a real watch page, finds the first video in the side list, and times from the
// click until that video plays:
// - spa: YouTube's own in-page switch (what a click does today);
// - full: a full page load of the same address (what a prerender would replace);
// - prerender: Forca prerenders the address first, then the click loads it as a full page.
// Sound is muted; YouTube's consent page is skipped with its SOCS cookie.
//
// Run: node_modules/.bin/electron fleet/research/site-speed/next-video.mjs
import { app, BrowserWindow, session } from 'electron'

const START = [
  'https://www.youtube.com/watch?v=aircAruvnKk',
  'https://www.youtube.com/watch?v=kCc8FmEb1nY',
  'https://www.youtube.com/watch?v=wjZofJX0v4M'
]
// Prerender is left out: YouTube's Trusted Types policy refuses the inserted rules.
const MODES = ['spa', 'full']
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const NEXT = `(() => {
  const a = [...document.querySelectorAll('#secondary a[href*="/watch?v="]')].find((x) => x.offsetWidth > 0)
  if (!a) return null
  a.scrollIntoView({ block: 'center' })
  const r = a.getBoundingClientRect()
  const id = new URL(a.href).searchParams.get('v')
  return { id, href: 'https://www.youtube.com/watch?v=' + id, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
})()`

// The player itself says which video it plays: the old one keeps playing for a moment after a click.
const playing = (id) => `(() => {
  const p = document.querySelector('#movie_player')
  const v = document.querySelector('video')
  const now = p && typeof p.getVideoData === 'function' ? p.getVideoData().video_id : null
  return now === ${JSON.stringify(id)} && !!v && !v.paused && v.currentTime > 0.05
})()`

const PRERENDER = (href) => `(() => {
  const s = document.createElement('script')
  const nonce = document.querySelector('script[nonce]')
  if (nonce) s.nonce = nonce.nonce
  s.type = 'speculationrules'
  s.textContent = ${JSON.stringify(JSON.stringify({ prerender: [{ source: 'list', urls: [href] }] }))}
  document.head.append(s)
  return !!nonce
})()`

app.on('window-all-closed', () => {})
app.whenReady().then(async () => {
  const results = []
  for (let run = 0; run < START.length; run++) {
    for (const mode of MODES) {
      const ses = session.fromPartition(`yt-${process.pid}-${run}-${mode}`)
      await ses.cookies.set({
        url: 'https://www.youtube.com',
        name: 'SOCS',
        value: 'CAI',
        domain: '.youtube.com',
        secure: true
      })
      const win = new BrowserWindow({
        x: 0,
        y: 0,
        width: 1280,
        height: 860,
        show: false,
        webPreferences: {
          session: ses,
          backgroundThrottling: false,
          offscreen: true,
          autoplayPolicy: 'no-user-gesture-required'
        }
      })
      win.webContents.setAudioMuted(true)
      // Offscreen: renders and paints without a window on the screen.
      win.webContents.setFrameRate(60)
      // YouTube reloads itself once (themeRefresh=1), which aborts the first load.
      await win.loadURL(START[run]).catch(() => {})
      await sleep(5000)
      const next = await win.webContents.executeJavaScript(NEXT).catch(() => null)
      if (!next) {
        results.push({
          mode,
          run,
          error: 'no next video',
          title: await win.webContents.executeJavaScript('document.title')
        })
        win.destroy()
        continue
      }
      let nonce = null
      if (mode === 'prerender') {
        nonce = await win.webContents
          .executeJavaScript(PRERENDER(next.href))
          .catch((e) => String(e))
        await sleep(5000)
      }
      const t0 = Date.now()
      if (mode === 'spa') {
        win.webContents.sendInputEvent({ type: 'mouseMove', x: next.x, y: next.y })
        win.webContents.sendInputEvent({
          type: 'mouseDown',
          x: next.x,
          y: next.y,
          button: 'left',
          clickCount: 1
        })
        win.webContents.sendInputEvent({
          type: 'mouseUp',
          x: next.x,
          y: next.y,
          button: 'left',
          clickCount: 1
        })
      } else {
        win.webContents
          .executeJavaScript(`location.assign(${JSON.stringify(next.href)})`)
          .catch(() => {})
      }
      let ms = null
      while (Date.now() - t0 < 15000) {
        const ok = await win.webContents.executeJavaScript(playing(next.id)).catch(() => false)
        if (ok) {
          ms = Date.now() - t0
          break
        }
        await sleep(40)
      }
      const prerendered =
        mode === 'prerender'
          ? await win.webContents
              .executeJavaScript(
                '(performance.getEntriesByType("navigation")[0] || {}).activationStart > 0'
              )
              .catch(() => null)
          : null
      results.push({ mode, run, next: next.id, ms, prerendered, nonce })
      win.destroy()
    }
  }
  console.log(JSON.stringify(results))
  const by = {}
  for (const r of results) {
    ;(by[r.mode] ??= []).push(r.ms)
  }
  for (const [mode, list] of Object.entries(by)) {
    console.log(mode, 'all', list.join(' '))
  }
  app.exit(0)
})
