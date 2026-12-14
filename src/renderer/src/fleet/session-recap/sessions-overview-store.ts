// Forca fork: whether "All chats at a glance" is open. The menu that opens it closes at once, so
// the dialog lives in the app root and reads this.
import { create } from 'zustand'

export const useSessionsOverview = create<{ open: boolean; setOpen: (open: boolean) => void }>(
  (set) => ({ open: false, setOpen: (open) => set({ open }) })
)
