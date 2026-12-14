import { create } from 'zustand'
import type { ChatKey } from '../tab-owner-model'
import type { QuickChatCameFrom } from './quick-chat-model'

type QuickChatState = {
  /** The workspace the open quick prompt starts its chat in; null while it is closed. */
  worktreeId: string | null
  /** Window only: where each new chat came from, for its "Back" button. */
  cameFrom: Partial<Record<ChatKey, QuickChatCameFrom>>
  open: (worktreeId: string) => void
  close: () => void
  setCameFrom: (chat: ChatKey, from: QuickChatCameFrom | null) => void
}

/** Forca fork: the quick prompt that starts a new chat over the one on screen. */
export const useQuickChat = create<QuickChatState>((set, get) => ({
  worktreeId: null,
  cameFrom: {},
  open: (worktreeId) => set({ worktreeId }),
  close: () => set({ worktreeId: null }),
  setCameFrom: (chat, from) => {
    const cameFrom = { ...get().cameFrom }
    if (from) {
      cameFrom[chat] = from
    } else {
      delete cameFrom[chat]
    }
    set({ cameFrom })
  }
}))
