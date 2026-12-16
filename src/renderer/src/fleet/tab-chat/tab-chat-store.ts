// Forca fork: the floating tab chat's state (fleet/plans/tab-chat.md, step 2). The window belongs
// to a pane (tab group) and talks about whatever tab is active in it; each tab keeps its own
// short thread until the app quits.
import { create } from 'zustand'
import type { TabChatContext, TabChatTurn } from '../../../../shared/fleet/tab-chat/tab-chat-prompt'

export type TabChatPane = { worktreeId: string; groupId: string }

export type TabChatThread = {
  turns: TabChatTurn[]
  busy: boolean
  error: string | null
  /** What the last read of the tab found; null until the first read. */
  context: TabChatContext | null
  /** The person took the tab's content off (× on its chip). */
  contextOff: boolean
  /** The person took the selection off (× on its chip). */
  selectionOff: boolean
}

/** Distance from the pane's bottom-right corner, in px. */
export type TabChatOffset = { right: number; bottom: number }

export const DEFAULT_TAB_CHAT_OFFSET: TabChatOffset = { right: 16, bottom: 16 }
const EMPTY_THREAD: TabChatThread = {
  turns: [],
  busy: false,
  error: null,
  context: null,
  contextOff: false,
  selectionOff: false
}

type TabChatState = {
  open: TabChatPane | null
  threads: Record<string, TabChatThread>
  offsets: Record<string, TabChatOffset>
  openFor: (pane: TabChatPane) => void
  close: () => void
  patchThread: (tabId: string, patch: Partial<TabChatThread>) => void
  setOffset: (worktreeId: string, offset: TabChatOffset) => void
  clearThread: (tabId: string) => void
}

export const useTabChat = create<TabChatState>((set) => ({
  open: null,
  threads: {},
  offsets: {},
  openFor: (pane) => set({ open: pane }),
  close: () => set({ open: null }),
  patchThread: (tabId, patch) =>
    set((state) => ({
      threads: {
        ...state.threads,
        [tabId]: { ...(state.threads[tabId] ?? EMPTY_THREAD), ...patch }
      }
    })),
  setOffset: (worktreeId, offset) =>
    set((state) => ({ offsets: { ...state.offsets, [worktreeId]: offset } })),
  clearThread: (tabId) =>
    set((state) => {
      const { [tabId]: _gone, ...threads } = state.threads
      return { threads }
    })
}))

export function getTabChatThread(tabId: string): TabChatThread {
  return useTabChat.getState().threads[tabId] ?? EMPTY_THREAD
}

export function useTabChatThread(tabId: string | null): TabChatThread {
  return useTabChat((state) => (tabId ? state.threads[tabId] : undefined) ?? EMPTY_THREAD)
}
