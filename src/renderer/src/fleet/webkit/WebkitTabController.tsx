// Forca fork: puts a tab in WebKit when its site needs FairPlay, and keeps the native WebKit view
// over the tab's area (fleet/plans/essential-sites.md, step 9). The view is drawn above all HTML,
// so while a Forca menu, popover or toast covers the tab it hides and its last picture shows here.
import React, { useEffect, useRef, useState } from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { OVERLAY_LAYER_SELECTOR } from '@/lib/overlay-interaction/visible-overlay'
import { registerBrowserClientPagePositionSync } from '@/components/browser-pane/host-guest/viewport/browser-client-page-position-driver'
import {
  isWebviewDragPassthroughActive,
  registerWebviewDragPassthroughSurface
} from '@/components/browser-pane/host-guest/drag/webview-drag-passthrough'
import { opensInWebkit } from '../../../../shared/fleet/webkit/webkit-tabs'
import { setWebkitTab, useWebkitTabs } from './webkit-tab-store'
import {
  enterWebkit,
  leaveWebkit,
  listenToWebkit,
  stayedInChromium,
  webkitAvailable
} from './webkit-tab-actions'

function pageExists(pageId: string): boolean {
  return Object.values(useAppStore.getState().browserPagesByWorkspace).some((pages) =>
    pages.some((page) => page.id === pageId)
  )
}

const TOAST = '[data-sonner-toast]'
const TOAST_GAP = 8
const MIN_HEIGHT = 120

/** Forca layers painted over `rect`, like hasVisibleOverlayOver() but listing them. */
function overlaysOver(rect: DOMRect, owner: Element): Element[] {
  return Array.from(document.querySelectorAll(OVERLAY_LAYER_SELECTOR)).filter((element) => {
    if (
      element.contains(owner) ||
      !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
    ) {
      return false
    }
    const box = element.getBoundingClientRect()
    return (
      box.width > 0 &&
      box.height > 0 &&
      box.left < rect.right &&
      box.right > rect.left &&
      box.top < rect.bottom &&
      box.bottom > rect.top
    )
  })
}

/** The tab's area with toasts cut off its top or bottom edge, or null when too little is left.
 *  A toast hiding the whole page (a first move's notice) would leave the tab blank. */
function areaBesideToasts(rect: DOMRect, toasts: Element[]): DOMRect | null {
  let top = rect.top
  let bottom = rect.bottom
  const middle = rect.top + rect.height / 2
  for (const toast of toasts) {
    const box = toast.getBoundingClientRect()
    if (box.top >= middle) {
      bottom = Math.min(bottom, box.top - TOAST_GAP)
    } else {
      top = Math.max(top, box.bottom + TOAST_GAP)
    }
  }
  return bottom - top >= MIN_HEIGHT ? new DOMRect(rect.left, top, rect.width, bottom - top) : null
}

function WebkitSurface({ pageId, url }: { pageId: string; url: string }): React.JSX.Element {
  const placeholder = useRef<HTMLDivElement | null>(null)
  const [picture, setPicture] = useState<string | null>(null)
  const firstUrl = useRef(url)
  useEffect(() => {
    const api = window.api.fleet?.webkit
    const element = placeholder.current
    if (!api || !element) {
      return
    }
    const startUrl = firstUrl.current
    let applied = ''
    const sync = (): void => {
      const full = element.getBoundingClientRect()
      // Shown whenever the tab is on screen, focused or not (a chat beside it keeps the focus).
      const visible =
        full.width > 0 &&
        full.height > 0 &&
        element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
      const overlays = visible ? overlaysOver(full, element) : []
      const toasts = overlays.filter((overlay) => overlay.matches(TOAST))
      const rect = toasts.length > 0 ? areaBesideToasts(full, toasts) : full
      const covered =
        visible && (isWebviewDragPassthroughActive() || overlays.length > toasts.length || !rect)
      const next = !visible
        ? 'hidden'
        : covered || !rect
          ? 'covered'
          : `${rect.left}|${rect.top}|${rect.width}|${rect.height}|${window.devicePixelRatio}`
      if (next === applied) {
        return
      }
      applied = next
      element.dataset.webkitView = next.includes('|') ? 'shown' : next
      if (!visible || covered || !rect) {
        void api
          .show({ pageId, url: startUrl, bounds: null, snapshot: covered })
          .then((dataUrl) => {
            if (dataUrl && applied === 'covered') {
              setPicture(dataUrl)
            }
          })
        return
      }
      setPicture(null)
      void api.show({
        pageId,
        url: startUrl,
        bounds: { x: rect.left, y: rect.top, width: rect.width, height: rect.height }
      })
    }
    const releaseSync = registerBrowserClientPagePositionSync(sync)
    const releaseDrag = registerWebviewDragPassthroughSurface(sync)
    sync()
    return () => {
      releaseSync()
      releaseDrag()
      // Only a tab still in WebKit hides; after a move back, show() would make a new view.
      if (pageId in useWebkitTabs.getState().tabs) {
        void api.show({ pageId, url: startUrl, bounds: null })
      }
      // A closed tab takes its WebKit view with it; a moved pane keeps it.
      queueMicrotask(() => {
        if (!pageExists(pageId)) {
          void api.close(pageId)
          setWebkitTab(pageId, null)
        }
      })
    }
  }, [pageId])
  return (
    <div
      ref={placeholder}
      data-webkit-tab={pageId}
      className="absolute inset-0 z-10 overflow-hidden bg-background"
    >
      {picture ? (
        <img src={picture} alt="" className="pointer-events-none size-full object-cover" />
      ) : null}
    </div>
  )
}

export function WebkitTabController({
  pageId,
  url
}: {
  pageId: string
  url: string
}): React.JSX.Element | null {
  const rules = useAppStoreKey('settings', (settings) => settings?.webkitSites)
  const inWebkit = useWebkitTabs((state) => pageId in state.tabs)
  const [available, setAvailable] = useState(false)
  useEffect(() => {
    let live = true
    void webkitAvailable().then((yes) => {
      if (live && yes) {
        listenToWebkit()
        setAvailable(true)
      }
    })
    return () => {
      live = false
    }
  }, [])
  useEffect(() => {
    if (!available) {
      return
    }
    const tab = useWebkitTabs.getState().tabs[pageId]
    if (!tab) {
      if (!stayedInChromium(pageId) && opensInWebkit(url, rules)) {
        enterWebkit(pageId, url)
      }
      return
    }
    if (url === tab.reportedUrl) {
      return
    }
    // The address bar sent the tab somewhere: WebKit sites load in place, others go to Chromium.
    if (opensInWebkit(url, rules)) {
      setWebkitTab(pageId, { ...tab, reportedUrl: url })
      window.api.fleet?.webkit?.load(pageId, url)
    } else {
      leaveWebkit(pageId, url)
    }
  }, [available, pageId, rules, url])
  return inWebkit ? <WebkitSurface pageId={pageId} url={url} /> : null
}
