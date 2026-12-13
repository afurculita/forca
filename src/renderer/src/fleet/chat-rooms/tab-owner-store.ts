import { create } from 'zustand'
import { useShallow } from '@/store/shallow'
import { readLocalJson, writeLocalJson } from '../browser/new-tab/local-json'
import {
  chatClosedTabs,
  chatOpenTabIds,
  closeOwnedTab,
  dropClosedTab,
  forgetChat,
  linkTabOwner,
  parseTabOwners,
  workspaceOwners,
  type ChatKey,
  type ClosedOwnedTab,
  type TabOpenedBy,
  type TabOwnerLink,
  type TabOwnersByWorkspace
} from './tab-owner-model'

const STORAGE_KEY = 'forca.chatRooms.tabOwners.v1'

type TabOwnerState = {
  byWorkspace: TabOwnersByWorkspace
  /** `at` keeps an older open time, for a closed tab that opens again in its old place. */
  link: (worktreeId: string, tabId: string, chat: ChatKey, by: TabOpenedBy, at?: number) => void
  close: (worktreeId: string, closed: Omit<ClosedOwnedTab, 'chat' | 'by'>) => void
  /** Removes a closed record, for example once its tab is open again. */
  dropClosed: (worktreeId: string, tabId: string) => void
  /** The chat was deleted: its tabs stay open and lose their owner. */
  forgetChat: (chat: ChatKey) => void
}

let saveTimer: ReturnType<typeof setTimeout> | null = null

/** Forca fork: the chat each tab belongs to, kept in this window's localStorage. */
export const useChatTabOwners = create<TabOwnerState>((set, get) => {
  const update = (next: (state: TabOwnersByWorkspace) => TabOwnersByWorkspace): void => {
    const current = get().byWorkspace
    const updated = next(current)
    if (updated === current) {
      return
    }
    set({ byWorkspace: updated })
    // Why a short delay: closing a group closes many tabs at once; one write covers them.
    if (saveTimer === null) {
      saveTimer = setTimeout(() => {
        saveTimer = null
        writeLocalJson(STORAGE_KEY, get().byWorkspace)
      }, 500)
    }
  }
  return {
    byWorkspace: parseTabOwners(readLocalJson(STORAGE_KEY)),
    link: (worktreeId, tabId, chat, by, at = Date.now()) =>
      update((state) => linkTabOwner(state, worktreeId, tabId, { chat, by, at })),
    close: (worktreeId, closed) => update((state) => closeOwnedTab(state, worktreeId, closed)),
    dropClosed: (worktreeId, tabId) => update((state) => dropClosedTab(state, worktreeId, tabId)),
    forgetChat: (chat) => update((state) => forgetChat(state, chat))
  }
})

/** The chat that owns a tab, or null. For code outside React. */
export function getChatTabOwner(worktreeId: string, tabId: string): TabOwnerLink | null {
  return workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links[tabId] ?? null
}

export function useChatTabOwner(worktreeId: string, tabId: string): TabOwnerLink | null {
  return useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).links[tabId] ?? null)
}

/** The open tabs a chat owns in a workspace, oldest first. */
export function useChatOpenTabIds(worktreeId: string, chat: ChatKey | null): string[] {
  return useChatTabOwners(
    useShallow((s) =>
      chat ? chatOpenTabIds(workspaceOwners(s.byWorkspace, worktreeId), chat) : []
    )
  )
}

/** The closed tabs a chat owned in a workspace, oldest first. */
export function useChatClosedTabs(worktreeId: string, chat: ChatKey | null): ClosedOwnedTab[] {
  return useChatTabOwners(
    useShallow((s) =>
      chat ? chatClosedTabs(workspaceOwners(s.byWorkspace, worktreeId), chat) : []
    )
  )
}
