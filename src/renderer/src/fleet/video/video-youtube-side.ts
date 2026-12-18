// Forca fork: the video tools in YouTube's own sidebar (fleet/plans/youtube.md, "Where the tools
// show"). The page keeps its layout; YouTube's right column (up next, playlist) is made invisible
// but keeps its room, and the tools are drawn over that room, from below YouTube's header to the
// bottom of the page. A switch on top shows YouTube's column again. When YouTube shows one column
// (a narrow window, theater mode), the tools dock beside the page instead; in full screen they hide.
import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { runInVideoPage } from './video-actions'

const POLL_MS = 500
/** Gap under YouTube's header. */
const GAP = 12

/** Which one YouTube's sidebar shows: the video tools or YouTube's own column. */
export const useYoutubeSideTab = create<{
  tab: 'tools' | 'youtube'
  setTab: (tab: 'tools' | 'youtube') => void
}>((set) => ({ tab: 'tools', setTab: (tab) => set({ tab }) }))

/** Where the tools go in the page's shell; null when YouTube shows no column beside the player. */
export type YoutubeSide = { left: number; top: number; width: number; height: number }

type GuestSide = {
  full: boolean
  beside: boolean
  left: number
  width: number
  head: number
}

/** Runs in the page (as text): hides or shows YouTube's column, and measures where it is. */
function sideScript(hide: boolean): string {
  return `(function () {
  try {
    var doc = document, html = doc.documentElement
    if (!doc.getElementById('forca-video-side')) {
      var style = doc.createElement('style')
      style.id = 'forca-video-side'
      style.textContent = 'html[data-forca-tools-side] #secondary { visibility: hidden !important; }'
      ;(doc.head || html).appendChild(style)
    }
    html.toggleAttribute('data-forca-tools-side', ${hide ? 'true' : 'false'})
    var side = doc.querySelector('ytd-watch-flexy #secondary') || doc.querySelector('#secondary')
    var main = doc.querySelector('ytd-watch-flexy #primary') || doc.querySelector('#primary')
    if (!side || !main) return null
    var s = side.getBoundingClientRect(), m = main.getBoundingClientRect()
    var head = doc.querySelector('#masthead-container')
    return {
      full: !!doc.fullscreenElement,
      beside: s.width > 200 && s.left >= m.right - 1,
      left: s.left,
      width: s.width,
      head: head ? head.getBoundingClientRect().bottom : 0
    }
  } catch (error) { return null }
})()`
}

function toGuestSide(raw: unknown): GuestSide | null {
  if (!raw || typeof raw !== 'object') {
    return null
  }
  const value: Partial<Record<keyof GuestSide, unknown>> = Object.fromEntries(Object.entries(raw))
  const num = (field: unknown): number =>
    typeof field === 'number' && Number.isFinite(field) ? field : 0
  return {
    full: value.full === true,
    beside: value.beside === true,
    left: num(value.left),
    width: num(value.width),
    head: num(value.head)
  }
}

/**
 * Keeps YouTube's column hidden while the tools show in its place, and says where that place is in
 * the shell: `undefined` while not known yet, `null` when there is no column beside the player,
 * 'full' while the video is full screen.
 */
export function useYoutubeSide(
  pageId: string,
  shell: HTMLElement | null,
  on: boolean
): YoutubeSide | null | 'full' | undefined {
  const tab = useYoutubeSideTab((s) => s.tab)
  const [side, setSide] = useState<YoutubeSide | null | 'full' | undefined>(undefined)
  useEffect(() => {
    if (!on || !shell) {
      setSide(undefined)
      return
    }
    let busy = false
    const measure = (): void => {
      const webview = webviewRegistry.get(pageId)
      if (busy || !webview) {
        return
      }
      busy = true
      void runInVideoPage(pageId, sideScript(tab === 'tools'), 1000)
        .then((raw) => {
          const guest = toGuestSide(raw)
          if (guest?.full) {
            setSide('full')
            return
          }
          if (!guest || !guest.beside) {
            setSide(null)
            return
          }
          const page = webview.getBoundingClientRect()
          const box = shell.getBoundingClientRect()
          const zoom = webview.getZoomFactor()
          const top = page.top - box.top + (guest.head + GAP) * zoom
          const next: YoutubeSide = {
            left: Math.round(page.left - box.left + guest.left * zoom),
            top: Math.round(top),
            width: Math.round(guest.width * zoom),
            height: Math.round(page.bottom - box.top - top)
          }
          setSide((current) =>
            current &&
            current !== 'full' &&
            current.left === next.left &&
            current.top === next.top &&
            current.width === next.width &&
            current.height === next.height
              ? current
              : next
          )
        })
        .finally(() => {
          busy = false
        })
    }
    const stop = installWindowVisibilityInterval({ run: measure, intervalMs: POLL_MS })
    return () => {
      stop()
      // YouTube's column comes back when the tools leave it.
      void runInVideoPage(pageId, sideScript(false), 1000)
    }
  }, [pageId, shell, on, tab])
  return side
}
