// Forca fork: puts the site theme's CSS into a page at document start (fleet/plans/site-themes.md,
// LOCAL-340). Runs from the browser pages' preload (adblock-page.ts), top frame only, as the
// webview's insertCSS did before. When the person changes a choice, main says so and the page
// swaps its CSS in place.
import type { IpcRenderer, WebFrame } from 'electron'
import { FLEET_SITE_THEME_CHANNELS } from '../../shared/fleet/site-themes/site-theme-table'

export function startSiteThemePage(ipcRenderer: IpcRenderer, webFrame: WebFrame): void {
  if (window !== window.top) {
    return
  }
  if (location.protocol !== 'http:' && location.protocol !== 'https:') {
    return
  }
  let key: string | null = null
  let current = ''
  // Each answer is numbered so a slow one cannot undo a newer one.
  let asked = 0
  const set = (css: string): void => {
    if (css === current) {
      return
    }
    if (key) {
      webFrame.removeInsertedCSS(key)
      key = null
    }
    current = css
    if (css) {
      key = webFrame.insertCSS(css)
    }
  }
  const ask = (): void => {
    const turn = ++asked
    void ipcRenderer
      .invoke(FLEET_SITE_THEME_CHANNELS.css, location.href)
      .then((css: unknown) => {
        if (turn === asked) {
          set(typeof css === 'string' ? css : '')
        }
      })
      .catch(() => {})
  }
  ipcRenderer.on(FLEET_SITE_THEME_CHANNELS.changed, ask)
  ask()
}
