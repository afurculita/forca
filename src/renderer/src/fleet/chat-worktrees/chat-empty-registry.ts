// Forca fork: which chat tabs are still empty, and how a started one continues in another workspace,
// so the composer footer can offer to move them (fleet/plans/chat-worktrees.md). The chat session
// reports it; nothing else stores it.
import { useEffect, useSyncExternalStore } from 'react'
import type { NativeChatForkOutcome } from '@/components/native-chat/messages/actions/native-chat-fork-launch'

/** Forks the chat's latest reply into another workspace; undefined when nothing started. */
export type ChatContinueInto = (worktreeId: string) => Promise<NativeChatForkOutcome | undefined>

const emptyTabs = new Set<string>()
const movers = new Map<string, ChatContinueInto>()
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

/** Called by the chat session: whether the tab has no message yet and nothing is running, and how
 *  it continues in another workspace once it has started. */
export function useChatEmptyReport(
  tabId: string,
  isEmpty: boolean,
  continueInto?: ChatContinueInto
): void {
  useEffect(() => {
    if (!continueInto) {
      return
    }
    movers.set(tabId, continueInto)
    notify()
    return () => {
      if (movers.get(tabId) === continueInto) {
        movers.delete(tabId)
        notify()
      }
    }
  }, [tabId, continueInto])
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

export function useChatCanContinueElsewhere(tabId: string): boolean {
  return useSyncExternalStore(subscribe, () => movers.has(tabId))
}

export function readChatContinueInto(tabId: string): ChatContinueInto | undefined {
  return movers.get(tabId)
}
