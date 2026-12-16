// Forca fork: how much RAM and CPU a chat's room uses, for the hover card on a chat's sidebar row.
// A room is the chat plus the tabs it owns. Terminals and the chat's own agent have their own
// processes, so they are counted; pages share the browser's processes, and files have none.
import type { MemorySnapshot } from '../../../../shared/diagnostics/process-stats-types'

export type RoomUsage = {
  /** Bytes, summed over the room's terminals and the chat's agent. */
  memory: number
  /** Percent of one core, so it can pass 100. */
  cpu: number
  /** How many process trees were counted: 0 means nothing of the room is running here. */
  counted: number
}

/** The terminal tab id in a pane key `<tab id>:<leaf id>`; null for any other key. */
function paneKeyTabId(paneKey: string | null): string | null {
  if (!paneKey) {
    return null
  }
  const at = paneKey.indexOf(':')
  return at > 0 ? paneKey.slice(0, at) : null
}

/**
 * Sums the room's usage in one workspace. `tabIds` holds every id the room's terminals go by (the
 * tab id and the terminal id), `agentSessionIds` the chat's own conversation.
 */
export function sumRoomUsage(
  snapshot: Pick<MemorySnapshot, 'worktrees'>,
  worktreeId: string,
  tabIds: ReadonlySet<string>,
  agentSessionIds: ReadonlySet<string>
): RoomUsage {
  const usage: RoomUsage = { memory: 0, cpu: 0, counted: 0 }
  const worktree = snapshot.worktrees.find((entry) => entry.worktreeId === worktreeId)
  if (!worktree) {
    return usage
  }
  for (const session of worktree.sessions) {
    const tabId = paneKeyTabId(session.paneKey)
    if (tabId !== null && tabIds.has(tabId)) {
      usage.memory += session.memory
      usage.cpu += session.cpu
      usage.counted += 1
    }
  }
  for (const chat of worktree.chats ?? []) {
    if (agentSessionIds.has(chat.agentSessionId)) {
      usage.memory += chat.memory
      usage.cpu += chat.cpu
      usage.counted += 1
    }
  }
  return usage
}
