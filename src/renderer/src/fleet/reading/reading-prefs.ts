// Forca fork: the reading mode switches in Settings › Browser (fleet/plans/reading-mode.md, step 4).
// Off, reading mode shows no 📖, ⌥R reaches the page, no page is opened in the view by itself, and
// open views close. With the AI layout off, the view uses only the page's own text: no layout call
// and no kept layout. "Simpler" and ✦ Ask still work, since they run only when asked. On wiki pages
// (fleet/plans/wikipedia.md, step 5), link previews on hover and "Read next" each have a switch.
import { create } from 'zustand'
import { useReading } from './reading-store'

export const READING_PREFS_KEY = 'forca.reading.prefs.v1'

export type ReadingPrefs = {
  enabled: boolean
  shaping: boolean
  /** Wiki articles: hovering a link or footnote shows its preview card. */
  wikiPeeks: boolean
  /** Wiki articles end with three related articles, asked from the page's wiki. */
  readNext: boolean
  /** Site themes (fleet/plans/site-themes.md): off, no page is restyled. */
  themes: boolean
}

export const DEFAULT_READING_PREFS: ReadingPrefs = {
  enabled: true,
  shaping: true,
  wikiPeeks: true,
  readNext: true,
  themes: true
}

const PREF_KEYS = ['enabled', 'shaping', 'wikiPeeks', 'readNext', 'themes'] as const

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
  const prefs = { ...DEFAULT_READING_PREFS }
  for (const key of PREF_KEYS) {
    const value = record[key]
    if (typeof value === 'boolean') {
      prefs[key] = value
    }
  }
  return prefs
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
    const next = { ...get(), ...patch }
    const prefs: ReadingPrefs = {
      enabled: next.enabled,
      shaping: next.shaping,
      wikiPeeks: next.wikiPeeks,
      readNext: next.readNext,
      themes: next.themes
    }
    const { enabled } = prefs
    set(prefs)
    try {
      window.localStorage.setItem(READING_PREFS_KEY, JSON.stringify(prefs))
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
