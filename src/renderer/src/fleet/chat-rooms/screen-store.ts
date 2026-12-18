import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'
import { parseScreen, sameScreen, type Screen } from './screen-model'

const STORAGE_KEY = 'forca.screens.v1'

type SavedScreens = { screens: Partial<Record<string, Screen>> }

function parseSavedScreens(raw: unknown): SavedScreens {
  const screens: Partial<Record<string, Screen>> = {}
  const stored = typeof raw === 'object' && raw !== null && 'screens' in raw ? raw.screens : null
  if (typeof stored === 'object' && stored !== null) {
    for (const [worktreeId, value] of Object.entries(stored)) {
      const screen = parseScreen(value)
      if (screen) {
        screens[worktreeId] = screen
      }
    }
  }
  return { screens }
}

// One entry per workspace, so windows saving at once keep each other's.
const saved = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseSavedScreens,
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'screens'),
  delayMs: 300
})

type ScreenState = SavedScreens & {
  setScreen: (worktreeId: string, screen: Screen) => void
}

/**
 * Forca fork: what each workspace's screen shows (screen-model.ts), kept in localStorage so a
 * restart shows the same thing.
 */
export const useScreens = create<ScreenState>((set, get) => ({
  ...saved.load(),
  setScreen: (worktreeId, screen) => {
    const current = get().screens[worktreeId]
    if (current && sameScreen(current, screen)) {
      return
    }
    set({ screens: { ...get().screens, [worktreeId]: screen } })
    saved.save()
  }
}))

saved.connect(
  () => ({ screens: useScreens.getState().screens }),
  (value) => useScreens.setState(value)
)
