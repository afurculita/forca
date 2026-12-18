// Forca fork: browser page id -> what it plays (fleet/plans/media-player.md, step 1). The rail,
// the sidebar rows and the mini player read this; now-playing-watch.ts fills it.
import { create } from 'zustand'
import { e2eConfig } from '@/app-shell/startup/e2e-config'
import type { NowPlayingEntry } from './now-playing-model'

type NowPlayingState = {
  byPage: Record<string, NowPlayingEntry>
  put: (entry: NowPlayingEntry) => void
  drop: (pageId: string) => void
}

export const useNowPlaying = create<NowPlayingState>((set) => ({
  byPage: {},
  put: (entry) => set((state) => ({ byPage: { ...state.byPage, [entry.pageId]: entry } })),
  drop: (pageId) =>
    set((state) => {
      if (!state.byPage[pageId]) {
        return state
      }
      const byPage = { ...state.byPage }
      delete byPage[pageId]
      return { byPage }
    })
}))

// Why: e2e tests read it the same way they read the app store (window.__store).
if ((import.meta.env.DEV || e2eConfig.exposeStore) && typeof window !== 'undefined') {
  ;(window as unknown as Record<string, unknown>).__forcaNowPlayingStore = useNowPlaying
}
