// Forca fork: lets Cmd-J open one task, or a chat's recap open a goal's page, on the fleet Tasks
// page, whether or not the page is open yet.
import type { FleetTaskRef } from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetScopeRef } from '../../../../../shared/fleet/trackers/overview-types'

export type FleetTaskOpenRequest =
  | { kind: 'task'; ref: FleetTaskRef }
  | { kind: 'scope'; scope: FleetScopeRef }

let pending: FleetTaskOpenRequest | null = null
const listeners = new Set<() => void>()

function request(next: FleetTaskOpenRequest): void {
  pending = next
  for (const listener of listeners) {
    listener()
  }
}

export function requestFleetTaskOpen(ref: FleetTaskRef): void {
  request({ kind: 'task', ref })
}

/** A goal's or project's page (fleet/plans/work-tracking.md, phase C). */
export function requestFleetScopeOpen(scope: FleetScopeRef): void {
  request({ kind: 'scope', scope })
}

/** The request waiting to open, once; later calls return null. */
export function takeFleetTaskOpenRequest(): FleetTaskOpenRequest | null {
  const next = pending
  pending = null
  return next
}

export function onFleetTaskOpenRequest(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
