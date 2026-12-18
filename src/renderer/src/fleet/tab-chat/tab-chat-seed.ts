// Forca fork: text another tool puts into a tab chat's box before it opens (the video transcript's
// "Ask" on selected words, fleet/plans/youtube.md). The box takes it once and clears it.
import { create } from 'zustand'

type TabChatSeedState = {
  seed: { tabId: string; text: string } | null
  put: (tabId: string, text: string) => void
  clear: () => void
}

export const useTabChatSeed = create<TabChatSeedState>((set) => ({
  seed: null,
  put: (tabId, text) => set({ seed: { tabId, text } }),
  clear: () => set({ seed: null })
}))
