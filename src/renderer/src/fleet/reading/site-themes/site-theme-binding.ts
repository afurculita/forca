// Forca fork: puts a site theme into a live page and takes it out again (fleet/plans/site-themes.md).
// The CSS goes in with the webview's insertCSS, again after each load (a new document drops it). The
// page's webview is looked up when the browser pages change, not while rendering (React Compiler
// would keep the first answer), so a webview made late, or again after a discard, gets the theme.
import { useAppStore } from '@/store/index'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'

export type SiteThemeParts = {
  css: string
  /** Runs after each load; empty for none. */
  script: string
  /** Runs once when the theme comes out, to undo `script`. */
  undo: string
  /** Gets the page's console lines: how its script asks Forca for things. */
  onMessage?: (pageId: string, line: string) => void
}

/** Keeps the theme on the page's webview until the returned function is called. */
export function bindSiteTheme(pageId: string, parts: SiteThemeParts): () => void {
  let webview: Electron.WebviewTag | null = null
  // Every insert's key for the current webview: a load in between can leave more than one.
  const keys: string[] = []
  const apply = (target: Electron.WebviewTag): void => {
    try {
      if (parts.css) {
        void target
          .insertCSS(parts.css)
          .then((key) => {
            if (webview === target) {
              keys.push(key)
            } else {
              void target.removeInsertedCSS(key).catch(() => undefined)
            }
          })
          .catch(() => undefined)
      }
      if (parts.script) {
        void target.executeJavaScript(parts.script).catch(() => undefined)
      }
    } catch {
      // Not ready yet: its dom-ready puts the theme in.
    }
  }
  const onReady = (): void => {
    // A new document came without the old styles.
    keys.length = 0
    if (webview) {
      apply(webview)
    }
  }
  const onConsole = (event: Event): void => {
    const line: unknown = Reflect.get(event, 'message')
    if (typeof line === 'string') {
      parts.onMessage?.(pageId, line)
    }
  }
  const release = (): void => {
    const target = webview
    webview = null
    if (!target) {
      return
    }
    target.removeEventListener('dom-ready', onReady)
    target.removeEventListener('console-message', onConsole)
    try {
      for (const key of keys) {
        void target.removeInsertedCSS(key).catch(() => undefined)
      }
      if (parts.undo) {
        void target.executeJavaScript(parts.undo).catch(() => undefined)
      }
    } catch {
      // The page is gone with its styles.
    }
    keys.length = 0
  }
  const attach = (): void => {
    const found = webviewRegistry.get(pageId) ?? null
    if (!found || found === webview) {
      return
    }
    // A webview made again after a discard: the old one is dropped.
    webview?.removeEventListener('dom-ready', onReady)
    webview?.removeEventListener('console-message', onConsole)
    keys.length = 0
    webview = found
    found.addEventListener('dom-ready', onReady)
    if (parts.onMessage) {
      found.addEventListener('console-message', onConsole)
    }
    apply(found)
  }
  attach()
  const unsubscribe = useAppStore.subscribeKeys(['browserPagesByWorkspace'], attach)
  return () => {
    unsubscribe()
    release()
  }
}
