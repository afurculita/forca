import { BrowserWindow, WebContentsView } from 'electron'
import { normalizeExternalBrowserUrl } from '../../../../shared/browser/navigation/browser-url'
import type {
  PopupChildWindowOptions,
  PopupOriginBarWindow
} from '../../../browser/guest-lifecycle/popups/presentation/browser-popup-window-contract'
import { discardBrowserPopupContents } from '../../../browser/guest-lifecycle/popups/presentation/browser-popup-native-window'
import { openPopupWithOriginBar } from '../../../browser/guest-lifecycle/popups/presentation/popup-origin-bar-window'
import { describeCommittedPopupOrigin } from '../../../browser/guest-lifecycle/popups/presentation/popup-committed-origin'
import { onFleetGuestVisibilityReport } from '../page-freeze'
import { trackPopupOverlayTab } from './popup-overlay-tracking'
import {
  layoutScript,
  popupOverlayChromeUrl,
  readPopupOverlayAction,
  showScript
} from './popup-overlay-chrome'
import {
  layoutPopupOverlay,
  sameRect,
  tabRectInWindow,
  type OverlayRect
} from './popup-overlay-layout'

type Anchor = { window: BrowserWindow; tabGuest: Electron.WebContents }

// A popup opened from a popup sits over the same tab as its opener.
const anchorByPopupContentsId = new Map<number, Anchor>()

function resolveAnchor(opener: Electron.WebContents): Anchor | null {
  const fromPopup = anchorByPopupContentsId.get(opener.id)
  if (fromPopup) {
    return fromPopup.window.isDestroyed() || fromPopup.tabGuest.isDestroyed() ? null : fromPopup
  }
  const host = opener.hostWebContents
  const window = host && !host.isDestroyed() ? BrowserWindow.fromWebContents(host) : null
  return window && !window.isDestroyed() ? { window, tabGuest: opener } : null
}

// Finds the tab's <webview> in the main window; null when it is hidden or off screen.
function measureTabScript(guestId: number): string {
  return `(() => {
    for (const el of document.querySelectorAll('webview')) {
      let id
      try { id = el.getWebContentsId() } catch { continue }
      if (id !== ${guestId}) continue
      const r = el.getBoundingClientRect()
      const onScreen = r.width >= 1 && r.height >= 1 && r.right > 0 && r.bottom > 0 &&
        r.left < window.innerWidth && r.top < window.innerHeight
      if (!onScreen || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return null
      return { x: r.left, y: r.top, width: r.width, height: r.height }
    }
    return null
  })()`
}

export type PopupOverlayInput = {
  opener: Electron.WebContents
  options: PopupChildWindowOptions
  initialUrl: string
  // Applies Orca's guest policies before the popup's first load; false rejects the popup.
  prepareContent: (contents: Electron.WebContents) => boolean
}

/**
 * Shows a page's popup as a card over the tab that opened it, inside the Forca window, instead
 * of a separate small window. The popup keeps its opener (sign-in and payment popups need it).
 * "Open as tab" loads its current address in a normal tab. Returns null when the popup cannot
 * be shown this way, so the caller falls back to a separate window.
 */
export function openPopupOverlay(input: PopupOverlayInput): PopupOriginBarWindow | null {
  const { options } = input
  // A native window already exists, or the popup is for a paired viewer's screen.
  if (options.nativeWindow || options.show === false) {
    return null
  }
  if (!options.webContents && !options.loadInitialUrl) {
    return null
  }
  const anchor = resolveAnchor(input.opener)
  if (!anchor) {
    return null
  }
  const { window, tabGuest } = anchor
  const host = window.webContents

  const chromeView = new WebContentsView({
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  })
  chromeView.setBackgroundColor('#00000000')
  const contentView = new WebContentsView({
    // Electron rejects explicit undefined; omit it to let WebContentsView create contents.
    ...(options.webContents === undefined ? {} : { webContents: options.webContents }),
    webPreferences: options.webPreferences
  })
  contentView.setBorderRadius(8)
  const chrome = chromeView.webContents
  const content = contentView.webContents
  if (!input.prepareContent(content)) {
    // Rejected: no fallback window either, and the page's first request must not go out.
    chrome.close()
    discardBrowserPopupContents(content)
    return { contentWebContents: content, close: () => {}, onClosed: (listener) => listener() }
  }
  chromeView.setVisible(false)
  contentView.setVisible(false)
  window.contentView.addChildView(chromeView)
  window.contentView.addChildView(contentView)
  anchorByPopupContentsId.set(content.id, anchor)

  const closedListeners: (() => void)[] = []
  let closed = false
  let tabRect: OverlayRect | null = null
  let focusedOnce = false

  // True when the card moved or hid.
  const applyLayout = (next: OverlayRect | null): boolean => {
    if (closed || sameRect(tabRect, next)) {
      return false
    }
    tabRect = next
    if (!next) {
      chromeView.setVisible(false)
      contentView.setVisible(false)
      return true
    }
    const layout = layoutPopupOverlay(next)
    chromeView.setBounds(next)
    contentView.setBounds(layout.content)
    void chrome.executeJavaScript(layoutScript(layout.cardInTab)).catch(() => {})
    chromeView.setVisible(true)
    contentView.setVisible(true)
    // Only the user's own click may take focus; an agent's popup waits for the user.
    if (!focusedOnce && !options.showWhenAppActive && window.isFocused()) {
      focusedOnce = true
      content.focus()
    }
    return true
  }
  const measure = async (): Promise<boolean> => {
    if (closed || host.isDestroyed() || tabGuest.isDestroyed()) {
      return false
    }
    try {
      const rect: OverlayRect | null = await host.executeJavaScript(measureTabScript(tabGuest.id))
      return applyLayout(rect ? tabRectInWindow(rect, host.getZoomFactor()) : null)
    } catch {
      return applyLayout(null)
    }
  }
  // A tab switch the user did not click (an agent, a shortcut) still reports its pages' visibility.
  const stopTracking = trackPopupOverlayTab(window, measure, onFleetGuestVisibilityReport)

  const renderChrome = (): void => {
    if (closed || chrome.isDestroyed() || content.isDestroyed()) {
      return
    }
    const { label, insecure } = describeCommittedPopupOrigin(content)
    const canOpenAsTab = normalizeExternalBrowserUrl(content.getURL()) !== null
    void chrome.executeJavaScript(showScript({ label, insecure, canOpenAsTab })).catch(() => {})
  }
  const handleInPageNavigate = (_e: Electron.Event, _url: string, isMainFrame: boolean): void => {
    if (isMainFrame) {
      renderChrome()
    }
  }
  content.on('did-navigate', renderChrome)
  content.on('did-navigate-in-page', handleInPageNavigate)
  content.on('did-finish-load', renderChrome)
  content.on('did-fail-load', renderChrome)

  const finish = (): void => {
    if (closed) {
      return
    }
    closed = true
    stopTracking()
    anchorByPopupContentsId.delete(content.id)
    if (!window.isDestroyed()) {
      window.contentView.removeChildView(contentView)
      window.contentView.removeChildView(chromeView)
    }
    if (!chrome.isDestroyed()) {
      chrome.close()
    }
    if (!content.isDestroyed()) {
      content.off('did-navigate', renderChrome)
      content.off('did-navigate-in-page', handleInPageNavigate)
      content.off('did-finish-load', renderChrome)
      content.off('did-fail-load', renderChrome)
      content.off('destroyed', finish)
      // Close, not destroy, so a sign-in page's unload handlers can still tell its opener.
      content.close()
    }
    for (const listener of closedListeners.splice(0)) {
      listener()
    }
  }
  // The page called window.close(), or Orca closed it.
  content.once('destroyed', finish)
  window.once('closed', finish)

  const openAsTab = async (url: string): Promise<void> => {
    // Loaded on use: the browser manager imports this file through its popup policy.
    const { browserManager } =
      await import('../../../browser/guest-lifecycle/manager/browser-manager')
    const browserPageId = tabGuest.isDestroyed()
      ? null
      : browserManager.getOwningTabIdForGuestWebContentsId(tabGuest.id)
    if (closed || !browserPageId || host.isDestroyed()) {
      return
    }
    // The same message main sends for a link opened in a new tab: the renderer adds the tab
    // next to its opener and shows it.
    host.send('browser:open-link-in-orca-tab', { browserPageId, url })
    finish()
  }
  chrome.on('page-title-updated', (event, title) => {
    event.preventDefault()
    const action = readPopupOverlayAction(title)
    if (action === 'close') {
      finish()
    } else if (action === 'tab') {
      const url = content.isDestroyed() ? null : normalizeExternalBrowserUrl(content.getURL())
      if (url) {
        void openAsTab(url)
      }
    }
  })
  chrome.once('did-finish-load', () => {
    renderChrome()
    if (tabRect) {
      void chrome
        .executeJavaScript(layoutScript(layoutPopupOverlay(tabRect).cardInTab))
        .catch(() => {})
    }
  })
  void chrome.loadURL(popupOverlayChromeUrl())

  if (options.loadInitialUrl && !options.webContents) {
    void content.loadURL(input.initialUrl, options.initialLoadOptions).catch(() => {})
  }
  return {
    contentWebContents: content,
    close: finish,
    onClosed: (listener: () => void): void => {
      if (closed) {
        listener()
        return
      }
      closedListeners.push(listener)
    }
  }
}

/**
 * The fork's popup entry point: an in-window card when it can be shown, else upstream's
 * separate window with an origin bar. A paired viewer's popup keeps the upstream path.
 */
export function openFleetPopup(
  opener: Electron.WebContents,
  shownToViewers: boolean,
  options: PopupChildWindowOptions,
  initialUrl: string,
  prepareContent: (contents: Electron.WebContents) => boolean
): PopupOriginBarWindow {
  return (
    (shownToViewers ? null : openPopupOverlay({ opener, options, initialUrl, prepareContent })) ??
    openPopupWithOriginBar(options, initialUrl, prepareContent)
  )
}
