// Forca fork: step 9a proof (fleet/plans/essential-sites.md, "Streaming sites in WebKit"). Puts the
// WebKit view add-on (native/macos-webkit-view) in a hidden Electron window and checks that WebKit
// offers FairPlay while Chromium has no Widevine, then whether streaming pages play. Hidden unless
// --show: WebKit starts no video in a window that is not on screen, so playback needs --show.
// Run: electron fleet/research/webkit/proof.mjs [--show] [url ...]
import { app, BrowserWindow } from 'electron'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const addon = createRequire(import.meta.url)(resolve('out/native/forca_webkit_view.node'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const pages = process.argv.slice(2).filter((arg) => arg.startsWith('https://'))
const show = process.argv.includes('--show')

const KEY_CHECK = `(async () => {
  const video = [{ contentType: 'video/mp4; codecs="avc1.42E01E"' }]
  const tries = {
    fairplay: ['com.apple.fps', [{ initDataTypes: ['sinf', 'skd'], videoCapabilities: video }]],
    widevine: ['com.widevine.alpha', [{ initDataTypes: ['cenc'], videoCapabilities: video }]],
    playready: ['com.microsoft.playready', [{ initDataTypes: ['cenc'], videoCapabilities: video }]]
  }
  const out = { ua: navigator.userAgent.slice(-60), legacyFps: typeof WebKitMediaKeys === 'function' && WebKitMediaKeys.isTypeSupported('com.apple.fps.1_0', 'video/mp4') }
  for (const [name, [system, config]] of Object.entries(tries)) {
    try { await navigator.requestMediaKeySystemAccess(system, config); out[name] = 'yes' } catch (e) { out[name] = 'no: ' + e.name }
  }
  return out
})()`

const PLAY_CHECK = `(async () => {
  const read = () => [...document.querySelectorAll('video')].map(v => ({ t: Math.round(v.currentTime * 10) / 10, paused: v.paused, ready: v.readyState, keys: !!(v.mediaKeys || v.webkitKeys), w: v.videoWidth, src: (v.currentSrc || '').slice(0, 40) }))
  const first = read()
  await new Promise(r => setTimeout(r, 4000))
  return { title: document.title.slice(0, 60), visible: document.visibilityState, first, later: read(), text: document.body.innerText.slice(0, 160).replace(/\\s+/g, ' ') }
})()`

// Accepts a consent banner and starts every video muted: a hidden window never autoplays.
const START = `(async () => {
  for (const b of document.querySelectorAll('button, a')) if (/^(accept|accept all|agree|allow all)$/i.test(b.textContent.trim())) b.click()
  await new Promise(r => setTimeout(r, 3000))
  const out = []
  for (const v of document.querySelectorAll('video')) { v.muted = true; try { await v.play(); out.push('playing') } catch (e) { out.push(e.name) } }
  return out
})()`

const evaluate = (id, script) =>
  new Promise((done) => addon.evaluate(id, script, (json) => done(JSON.parse(json))))

if (!show) {
  app.setActivationPolicy?.('accessory')
}
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1280, height: 800, show, title: 'Forca WebKit proof' })
  await win.loadURL('https://example.com')
  console.log('chromium', JSON.stringify(await win.webContents.executeJavaScript(KEY_CHECK)))
  const id = addon.create(win.getNativeWindowHandle(), '')
  addon.setFrame(id, 0, 0, 1280, 800)
  addon.load(id, 'https://example.com')
  await sleep(3000)
  console.log('webkit', JSON.stringify(await evaluate(id, KEY_CHECK)))
  for (const url of pages) {
    addon.load(id, url)
    await sleep(12000)
    console.log('start', JSON.stringify(await evaluate(id, START)))
    for (let round = 0; round < (show ? 6 : 1); round++) {
      await sleep(show ? 5000 : 6000)
      console.log('page', url, JSON.stringify(await evaluate(id, PLAY_CHECK)))
    }
  }
  addon.destroy(id)
  app.quit()
})
