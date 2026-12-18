// Forca fork (fleet/plans/dev-pill.md): asks the pill of one page to open its dev panel, with
// the search already filled in. A tool that needs the panel's submenu (Routes, App states, Open
// in) opens the panel at that tile.
import { create } from 'zustand'

export type DevPanelRequest = { browserPageId: string; query: string; seq: number }

export const useDevPanelRequest = create<{ request: DevPanelRequest | null }>(() => ({
  request: null
}))

let seq = 0

export function requestDevPanel(browserPageId: string, query = ''): void {
  seq += 1
  useDevPanelRequest.setState({ request: { browserPageId, query, seq } })
}

/** The pill took the request: clear it, unless a newer one came in meanwhile. */
export function takeDevPanelRequest(request: DevPanelRequest): void {
  if (useDevPanelRequest.getState().request === request) {
    useDevPanelRequest.setState({ request: null })
  }
}
