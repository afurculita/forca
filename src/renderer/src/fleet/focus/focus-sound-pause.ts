// Forca fork: pausing the Focus sound from the "now playing" card (fleet/plans/media-player.md,
// step 5, 2C). A pause holds for the session it was made in only, so the next session starts
// with its sound on. It is kept apart from the session's sound choice: pausing must not make
// Forca remember "off" for the mood.
import { create } from 'zustand'

type FocusSoundPause = {
  /** The session whose sound is paused, or null. */
  pausedFor: string | null
  setPaused: (sessionId: string, paused: boolean) => void
}

export const useFocusSoundPause = create<FocusSoundPause>((set) => ({
  pausedFor: null,
  setPaused: (sessionId, paused) => set({ pausedFor: paused ? sessionId : null })
}))
