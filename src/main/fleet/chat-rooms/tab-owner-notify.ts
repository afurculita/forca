import {
  pickFleetTabOwnerIds,
  type FleetTabOwnerEvent,
  type FleetTabOwnerIds
} from '../../../shared/fleet/chat-rooms/tab-owner-ids'

// No Electron import here: upstream's runtime (which also runs headless) reaches this file.
// installFleet sets the sink that forwards events to the app windows.
let sink: ((event: FleetTabOwnerEvent) => void) | null = null

export function setFleetTabOwnerSink(next: ((event: FleetTabOwnerEvent) => void) | null): void {
  sink = next
}

/**
 * Called with `browser.tabCreate`'s params and result. When the CLI named the chat that ran it,
 * tells the windows so the new tab gets that chat as its owner. Returns the result unchanged.
 */
export function noteFleetTabOwner<T extends { browserPageId: string }>(
  params: FleetTabOwnerIds,
  result: T
): T {
  const owner = pickFleetTabOwnerIds(params)
  if (sink && owner) {
    try {
      sink({ ...owner, browserPageId: result.browserPageId, at: Date.now() })
    } catch {
      // The tab is already made; a failed note must never fail the CLI call.
    }
  }
  return result
}
