// Forca fork: tells main when a page asks for Widevine or PlayReady and Chromium refuses, so the
// site can move to a WebKit tab with FairPlay (fleet/plans/essential-sites.md, step 9). Only the
// top frame counts (an ad's player does not), and a page tells at most once.
import type { IpcRenderer, WebFrame } from 'electron'
import { FLEET_WEBKIT_CHANNELS } from '../../shared/fleet/webkit/webkit-tabs'

// Runs in the page's own world, where the site calls it.
const WRAP = `((eventName) => {
  const ask = navigator.requestMediaKeySystemAccess
  if (typeof ask !== 'function') return
  let told = false
  navigator.requestMediaKeySystemAccess = function (keySystem, configs) {
    return ask.call(this, keySystem, configs).catch((error) => {
      if (!told && /^(com\\.widevine\\.alpha|com\\.microsoft\\.playready)/.test(String(keySystem))) {
        told = true
        window.dispatchEvent(new Event(eventName))
      }
      throw error
    })
  }
})`

export function startDrmWatch(ipcRenderer: IpcRenderer, webFrame: WebFrame): void {
  if (process.platform !== 'darwin' || window.top !== window || location.protocol !== 'https:') {
    return
  }
  const eventName = `forca-drm-refused-${Math.random().toString(36).slice(2)}`
  window.addEventListener(
    eventName,
    () => ipcRenderer.send(FLEET_WEBKIT_CHANNELS.drmRefused, location.href),
    { once: true }
  )
  void webFrame.executeJavaScript(`${WRAP}(${JSON.stringify(eventName)})`).catch(() => {})
}
