import { create } from 'zustand'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import type { FleetAppRoute } from '../../../../../shared/fleet/app-routes'

// Forca fork (LOCAL-269): the route waiting for its values (`/posts/[id]` asks for `id`), and
// opening a route in the page.

type RoutePrompt = { browserPageId: string; pageUrl: string; route: FleetAppRoute }

export const useRoutePrompt = create<{
  prompt: RoutePrompt | null
  ask: (prompt: RoutePrompt) => void
  close: () => void
}>((set) => ({
  prompt: null,
  ask: (prompt) => set({ prompt }),
  close: () => set({ prompt: null })
}))

/** Loads `url` in the page, the way a link in it would. */
export function openInPage(browserPageId: string, url: string): void {
  void webviewRegistry
    .get(browserPageId)
    ?.loadURL(url)
    .catch(() => undefined)
}
