// Forca fork: step 9a proof (fleet/plans/essential-sites.md, "Streaming sites in WebKit"). Puts the
// WebKit view add-on (native/macos-webkit-view) in a hidden Electron window and checks that WebKit
// offers FairPlay while Chromium has no Widevine, then whether streaming pages play. Hidden unless
// --show: WebKit starts no video in a window that is not on screen, so playback needs --show.
// Run: electron fleet/research/webkit/proof.mjs [--show] [--fairplay] [url ...]
// --fairplay plays EZDRM's public FairPlay demo stream (the 9a proof, 2026-12-24).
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
  const read = () => [...document.querySelectorAll('video')].map(v => ({ t: Math.round(v.currentTime * 10) / 10, paused: v.paused, ready: v.readyState, keys: !!(v.mediaKeys || v.webkitKeys), w: v.videoWidth, src: (v.currentSrc || '').slice(0, 160) }))
  const first = read()
  // Is the stream encrypted? FairPlay HLS names its key as EXT-X-KEY with an skd:// address.
  let encryption = null
  const src = document.querySelector('video')?.currentSrc || ''
  if (src.endsWith('.m3u8')) {
    try {
      const master = await (await fetch(src)).text()
      const variant = master.split('\\n').find(l => l && !l.startsWith('#'))
      const media = variant ? await (await fetch(new URL(variant, src))).text() : ''
      encryption = [...master.split('\\n'), ...media.split('\\n')].filter(l => /EXT-X-(SESSION-)?KEY/.test(l)).map(l => l.slice(0, 120)).slice(0, 3)
    } catch (e) { encryption = 'fetch failed: ' + e.message }
  }
  await new Promise(r => setTimeout(r, 4000))
  return { encryption, title: document.title.slice(0, 60), visible: document.visibilityState, first, later: read(), text: document.body.innerText.slice(0, 160).replace(/\\s+/g, ' '), error: document.querySelector('.bmpui-ui-errormessage-label')?.textContent || null, drm: [...document.querySelectorAll('select option:checked, input:checked, label, button')].map(e => (e.textContent || e.value || '').trim()).filter(t => /fairplay|widevine|playready|clearkey|hls|dash/i.test(t)).slice(0, 8) }
})()`

// Accepts a consent banner and starts every video muted: a hidden window never autoplays.
const START = `(async () => {
  for (const b of document.querySelectorAll('button, a')) if (/^(accept|accept all|agree|allow all)$/i.test(b.textContent.trim())) b.click()
  await new Promise(r => setTimeout(r, 3000))
  // Bitmovin's DRM demo: FairPlay plays HLS, so pick HLS and load before playing.
  const type = document.querySelector('#available-manifest-type, [name=available-manifest-type]')
  const options = type ? [...type.options].map(o => o.value) : []
  if (type && options.includes('hls')) { type.value = 'hls'; type.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('#load-btn, [name=load-btn]')?.click(); await new Promise(r => setTimeout(r, 4000)) }
  const big = document.querySelector('.bmpui-ui-hugeplaybacktogglebutton, .bmpui-ui-playbacktogglebutton, [aria-label="Play"]')
  if (big) big.click()
  const out = { options, clicked: !!big, visible: document.visibilityState, play: [] }
  for (const v of document.querySelectorAll('video')) { v.muted = true; v.play().then(() => out.play.push('ok'), (e) => out.play.push(e.name)) }
  await new Promise(r => setTimeout(r, 1000))
  return out
})()`

// A real FairPlay stream (EZDRM's public demo): certificate, key session, license, then play. Run on
// any https page, so the page counts as secure.
const FAIRPLAY = `(async () => {
  const base = 'https://fps.ezdrm.com'
  const log = []
  const video = document.createElement('video')
  video.muted = true
  video.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;background:#000;z-index:99999'
  document.body.append(video)
  try {
    const cert = new Uint8Array(await (await fetch(base + '/demo/video/eleisure.cer')).arrayBuffer())
    log.push('certificate ' + cert.length + ' bytes')
    // The older WebKit key API, as Apple's FairPlay sample and most players use for HLS streams
    // (the newer one failed to decode this stream): init data + content id + certificate.
    const join = (initData, id, cert) => {
      const buffer = new ArrayBuffer(initData.byteLength + 4 + id.byteLength + 4 + cert.byteLength)
      const view = new DataView(buffer)
      let at = 0
      new Uint8Array(buffer, at, initData.byteLength).set(initData)
      at += initData.byteLength
      view.setUint32(at, id.byteLength, true)
      at += 4
      new Uint16Array(buffer, at, id.length).set(id)
      at += id.byteLength
      view.setUint32(at, cert.byteLength, true)
      at += 4
      new Uint8Array(buffer, at, cert.byteLength).set(cert)
      return new Uint8Array(buffer)
    }
    video.addEventListener('webkitneedkey', (event) => {
      const skd = String.fromCharCode(...new Uint16Array(event.initData.buffer)).replace(/^[^s]*/, '')
      const contentId = skd.split(';')[1] || ''
      log.push('needkey: ' + skd.slice(0, 60))
      if (!video.webkitKeys) video.webkitSetMediaKeys(new WebKitMediaKeys('com.apple.fps.1_0'))
      const id = Uint16Array.from(contentId, (c) => c.charCodeAt(0))
      const session = video.webkitKeys.createSession('video/mp4', join(event.initData, id, cert))
      session.addEventListener('webkitkeymessage', async (message) => {
        log.push('license request ' + message.message.byteLength + ' bytes')
        try {
          const reply = await fetch(base + '/api/licenses/' + contentId, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: message.message })
          const ckc = new Uint8Array(await reply.arrayBuffer())
          log.push('license reply ' + reply.status + ', ' + ckc.length + ' bytes')
          session.update(ckc)
        } catch (e) { log.push('license failed: ' + e.message) }
      })
      session.addEventListener('webkitkeyadded', () => log.push('key added'))
      session.addEventListener('webkitkeyerror', () => log.push('key error ' + (session.error && session.error.code) + ' ' + (session.error && session.error.systemCode)))
    })
    video.addEventListener('error', () => log.push('video error ' + (video.error && video.error.code) + ' ' + (video.error && video.error.message)))
    video.src = base + '/demo/video/ezdrm.m3u8'
    video.play().then(() => log.push('play ok'), (e) => log.push('play: ' + e.name))
  } catch (e) { log.push('failed: ' + e.name + ' ' + e.message) }
  window.__fairplayLog = log
  await new Promise((r) => setTimeout(r, 8000))
  return log
})()`

const evaluate = (id, script) =>
  new Promise((done) => addon.evaluate(id, script, (json) => done(JSON.parse(json))))

if (!show) {
  app.setActivationPolicy?.('accessory')
}
app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    title: 'Forca WebKit proof'
  })
  if (show) {
    // Shown without taking keyboard focus from the app in front.
    win.showInactive()
  }
  await win.loadURL('https://example.com')
  console.log('window', win.getMediaSourceId())
  console.log('chromium', JSON.stringify(await win.webContents.executeJavaScript(KEY_CHECK)))
  const id = addon.create(win.getNativeWindowHandle(), '')
  addon.setFrame(id, 0, 0, 1280, 800)
  addon.load(id, 'https://example.com')
  await sleep(3000)
  console.log('webkit', JSON.stringify(await evaluate(id, KEY_CHECK)))
  if (process.argv.includes('--fairplay')) {
    addon.load(id, 'https://example.com')
    await sleep(3000)
    console.log('fairplay', JSON.stringify(await evaluate(id, FAIRPLAY)))
    for (let round = 0; round < 4; round++) {
      await sleep(5000)
      console.log(
        'fairplay',
        JSON.stringify(
          await evaluate(
            id,
            `({ log: window.__fairplayLog, t: Math.round(document.querySelector('video').currentTime * 10) / 10, ready: document.querySelector('video').readyState, w: document.querySelector('video').videoWidth, keys: !!(document.querySelector('video').mediaKeys || document.querySelector('video').webkitKeys), visible: document.visibilityState })`
          )
        )
      )
    }
  }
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
