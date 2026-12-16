// Forca fork: which chat tabs are still empty, so the composer footer can offer to move them
// (fleet/plans/chat-worktrees.md, phase 2). The chat session reports it; nothing else stores it.
import { useEffect, useSyncExternalStore } from 'react'

const emptyTabs = new Set<string>()
const listeners = new Set<() => void>()

function notify(): void {
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Called by the chat session: the tab has no message yet and nothing is running. */
export function useChatEmptyReport(tabId: string, isEmpty: boolean): void {
  useEffect(() => {
    if (!isEmpty) {
      return
    }
    emptyTabs.add(tabId)
    notify()
    return () => {
      emptyTabs.delete(tabId)
      notify()
    }
  }, [tabId, isEmpty])
}

export function useChatIsEmpty(tabId: string): boolean {
  return useSyncExternalStore(subscribe, () => emptyTabs.has(tabId))
}
