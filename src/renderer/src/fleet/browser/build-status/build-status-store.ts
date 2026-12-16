import { useEffect, useSyncExternalStore } from 'react'
import type {
  FleetBuildHint,
  FleetBuildStatus,
  FleetBuildStatusEvent
} from '../../../../../shared/fleet/build-status'

// Forca fork (LOCAL-263): build status per browser page, sent by main
// (src/main/fleet/browser/build-status.ts). Only pages with a dev badge are watched.

const byPageId = new Map<string, FleetBuildStatus>()
const listeners = new Set<() => void>()
let listening = false

function apply(event: FleetBuildStatusEvent): void {
  if (event.status) {
    byPageId.set(event.browserPageId, event.status)
  } else if (!byPageId.delete(event.browserPageId)) {
    return
  }
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Asks main to watch the page's live-reload socket and returns its build status as it changes.
 * A null page (no dev server found for it) is not watched.
 */
export function useBuildStatus(
  browserPageId: string | null,
  hint: FleetBuildHint | null
): FleetBuildStatus | null {
  useEffect(() => {
    const api = window.api.fleet?.buildStatus
    if (!api || !browserPageId) {
      return
    }
    if (!listening) {
      // One listener for the whole window, kept for its life like the error counts' listener.
      listening = true
      api.onChanged(apply)
    }
    let cancelled = false
    void api
      .watch(browserPageId, hint)
      .then((status) => {
        if (!cancelled) {
          apply({ browserPageId, status })
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [browserPageId, hint])
  return useSyncExternalStore(subscribe, () =>
    browserPageId ? (byPageId.get(browserPageId) ?? null) : null
  )
}
