import { useCallback, useContext, useState } from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { NativeChatViewTabContext } from '@/components/native-chat/pane/ownership/native-chat-view-memory'
import { chatKeyForTab } from './tab-owner-resolve'
import type { ChatKey } from './tab-owner-model'
import { findOwnTab } from './workspace-tabs'

/** The tab a chat is shown in. */
export type ChatTabRef = { tabId: string; worktreeId: string }

/** A chat drawn over a terminal pane has no chat-tab context; its pane names the tab. */
function terminalChatTab(element: HTMLElement): ChatTabRef | null {
  const id = element.closest('[data-terminal-tab-id]')?.getAttribute('data-terminal-tab-id')
  if (!id) {
    return null
  }
  const found = findOwnTab(
    useAppStore.getState().unifiedTabsByWorktree,
    (candidate) =>
      candidate.id === id || (candidate.contentType === 'terminal' && candidate.entityId === id)
  )
  return found ? { tabId: found.tab.id, worktreeId: found.worktreeId } : null
}

/**
 * The chat tab around this component. A native chat names it through context; a chat over a
 * terminal is found from the DOM, so render something with `probe` as its ref until it is known.
 */
export function useChatTabRef(): {
  chatTab: ChatTabRef | null
  probe: (element: HTMLElement | null) => void
} {
  const viewTab = useContext(NativeChatViewTabContext)
  const [coverTab, setCoverTab] = useState<ChatTabRef | null>(null)
  const probe = useCallback((element: HTMLElement | null) => {
    if (element) {
      setCoverTab(terminalChatTab(element))
    }
  }, [])
  return { chatTab: viewTab ?? coverTab, probe }
}

/** The chat shown in a tab, and when its tab was made. */
export function useChatOfTab(chatTab: ChatTabRef | null): {
  chat: ChatKey | null
  createdAt: number | null
} {
  const tab = useAppStoreKey('unifiedTabsByWorktree', (byWorktree) =>
    chatTab
      ? byWorktree[chatTab.worktreeId]?.find((entry) => entry.id === chatTab.tabId)
      : undefined
  )
  return { chat: tab ? chatKeyForTab(tab) : null, createdAt: tab?.createdAt ?? null }
}
