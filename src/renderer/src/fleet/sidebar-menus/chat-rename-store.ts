import { create } from 'zustand'

/** The chat the rename dialog is open for. `tabId` is the id the store's setTabCustomTitle takes. */
export type ChatRenameTarget = { tabId: string; title: string }

/** Lives outside the menu, because the menu closes (and unmounts) before the dialog opens. */
export const useChatRename = create<{
  target: ChatRenameTarget | null
  open: (target: ChatRenameTarget) => void
  close: () => void
}>((set) => ({
  target: null,
  open: (target) => set({ target }),
  close: () => set({ target: null })
}))
