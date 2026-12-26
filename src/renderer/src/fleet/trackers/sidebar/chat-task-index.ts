// Forca fork: the task each chat works on, for its tab key, sidebar row and task bar. Two sources
// fill it: each chat's own read (its task bar and recap, `publishChatTask`), which wins, and the
// sidebar's Work section (`publishChatTasks`), so a key shows with the sidebar closed too
// (fleet/plans/work-in-forca.md, phase A; fleet/plans/tasks-redesign.md, In a chat).
import { useSyncExternalStore } from 'react'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'

let fromSidebar: ReadonlyMap<string, FleetTaskSummary> = new Map()
/** A chat's own read; null means it read no task. */
const fromChat = new Map<string, FleetTaskSummary | null>()
const listeners = new Set<() => void>()

function tell(): void {
  for (const listener of listeners) {
    listener()
  }
}

export function publishChatTasks(next: ReadonlyMap<string, FleetTaskSummary>): void {
  fromSidebar = next
  tell()
}

const same = (a: FleetTaskSummary | null | undefined, b: FleetTaskSummary | null) =>
  (a ?? null) === b ||
  (a?.key === b?.key &&
    a?.title === b?.title &&
    a?.status?.id === b?.status?.id &&
    a?.updatedAt === b?.updatedAt)

/** What one chat read for itself; it wins over the sidebar's guess. */
export function publishChatTask(sessionId: string, task: FleetTaskSummary | null): void {
  if (fromChat.has(sessionId) && same(fromChat.get(sessionId), task)) {
    return
  }
  fromChat.set(sessionId, task)
  tell()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function chatTaskOf(sessionId: string): FleetTaskSummary | undefined {
  return fromChat.has(sessionId)
    ? (fromChat.get(sessionId) ?? undefined)
    : fromSidebar.get(sessionId)
}

/** The task a chat works on, if its own read or the Work section knows one. */
export function useChatTask(sessionId: string | null): FleetTaskSummary | undefined {
  return useSyncExternalStore(subscribe, () => (sessionId ? chatTaskOf(sessionId) : undefined))
}
