// Forca fork: lets Cmd-J open one task on the fleet Tasks page, whether or not the page is open yet.
import type { FleetTaskRef } from '../../../../../shared/fleet/trackers/tracker-types'

let pending: FleetTaskRef | null = null
const listeners = new Set<() => void>()

export function requestFleetTaskOpen(ref: FleetTaskRef): void {
  pending = ref
  for (const listener of listeners) {
    listener()
  }
}

/** The task waiting to open, once; later calls return null. */
export function takeFleetTaskOpenRequest(): FleetTaskRef | null {
  const ref = pending
  pending = null
  return ref
}

export function onFleetTaskOpenRequest(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
