// Forca fork: the task each chat works on, published by the sidebar's Work section and read by
// chat rows to show the task's key (fleet/plans/work-in-forca.md, phase A).
import { useSyncExternalStore } from 'react'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'

let index: ReadonlyMap<string, FleetTaskSummary> = new Map()
const listeners = new Set<() => void>()

export function publishChatTasks(next: ReadonlyMap<string, FleetTaskSummary>): void {
  index = next
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The task a chat works on, if the Work section knows one. */
export function useChatTask(sessionId: string | null): FleetTaskSummary | undefined {
  return useSyncExternalStore(subscribe, () => (sessionId ? index.get(sessionId) : undefined))
}
