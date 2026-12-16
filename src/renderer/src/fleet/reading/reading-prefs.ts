// Forca fork: the reading mode switches in Settings › Browser (fleet/plans/reading-mode.md, step 4).
// Off, reading mode shows no 📖, ⌥R reaches the page, no page is opened in the view by itself, and
// open views close. With the AI layout off, the view uses only the page's own text: no layout call
// and no kept layout. "Simpler" and ✦ Ask still work, since they run only when asked.
import { create } from 'zustand'
import { useReading } from './reading-store'

export const READING_PREFS_KEY = 'forca.reading.prefs.v1'

export type ReadingPrefs = { enabled: boolean; shaping: boolean }

export const DEFAULT_READING_PREFS: ReadingPrefs = { enabled: true, shaping: true }

/** Saved prefs; a missing or broken value keeps the default. */
export function parseReadingPrefs(raw: string | null): ReadingPrefs {
  let saved: unknown = null
  try {
    saved = raw ? JSON.parse(raw) : null
  } catch {
    saved = null
  }
  if (typeof saved !== 'object' || saved === null) {
    return DEFAULT_READING_PREFS
  }
  const record = saved as Record<string, unknown>
  return {
    enabled: typeof record.enabled === 'boolean' ? record.enabled : DEFAULT_READING_PREFS.enabled,
    shaping: typeof record.shaping === 'boolean' ? record.shaping : DEFAULT_READING_PREFS.shaping
  }
}

function readStored(): ReadingPrefs {
  try {
    return parseReadingPrefs(window.localStorage.getItem(READING_PREFS_KEY))
  } catch {
    return DEFAULT_READING_PREFS
  }
}

type PrefsState = ReadingPrefs & { setPrefs: (patch: Partial<ReadingPrefs>) => void }

export const useReadingPrefs = create<PrefsState>((set, get) => ({
  ...(typeof window === 'undefined' ? DEFAULT_READING_PREFS : readStored()),
  setPrefs: (patch) => {
    const { enabled, shaping } = { ...get(), ...patch }
    set({ enabled, shaping })
    try {
      window.localStorage.setItem(READING_PREFS_KEY, JSON.stringify({ enabled, shaping }))
    } catch {
      // Storage full or off: the switch still holds until the app quits.
    }
    if (!enabled) {
      // Turning reading mode off closes the views that are open; the pages stay where they are.
      const reading = useReading.getState()
      for (const pageId of Object.keys(reading.open)) {
        reading.hide(pageId)
      }
    }
  }
}))
