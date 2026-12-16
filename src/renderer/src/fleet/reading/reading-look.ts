// Forca fork: how the reading view looks (fleet/plans/reading-mode.md, step 1). One look for every
// page, kept in localStorage.
import { create } from 'zustand'

export type ReadingFont = 'serif' | 'sans'
export type ReadingWidth = 'narrow' | 'medium' | 'wide'
export type ReadingTheme = 'light' | 'sepia' | 'dark'

export type ReadingLook = {
  /** Body text size in px. */
  size: number
  font: ReadingFont
  width: ReadingWidth
  theme: ReadingTheme
}

export const READING_SIZES = [15, 16, 17, 18, 19, 20, 22, 24] as const
export const READING_WIDTHS: Record<ReadingWidth, string> = {
  narrow: '58ch',
  medium: '68ch',
  wide: '80ch'
}
export const DEFAULT_READING_LOOK: ReadingLook = {
  size: 19,
  font: 'serif',
  width: 'medium',
  theme: 'light'
}

const STORAGE_KEY = 'forca.reading.look'

function pick<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return options.find((option) => option === value) ?? fallback
}

/** The stored look, with any missing or broken field set to its default. */
export function parseReadingLook(raw: string | null): ReadingLook {
  let value: unknown = null
  try {
    value = raw ? JSON.parse(raw) : null
  } catch {
    value = null
  }
  const record: Record<string, unknown> =
    typeof value === 'object' && value !== null ? { ...value } : {}
  const size = READING_SIZES.find((option) => option === record.size)
  return {
    size: size ?? DEFAULT_READING_LOOK.size,
    font: pick(record.font, ['serif', 'sans'], DEFAULT_READING_LOOK.font),
    width: pick(record.width, ['narrow', 'medium', 'wide'], DEFAULT_READING_LOOK.width),
    theme: pick(record.theme, ['light', 'sepia', 'dark'], DEFAULT_READING_LOOK.theme)
  }
}

/** The next text size up (+1) or down (-1), staying within the list. */
export function stepReadingSize(size: number, step: 1 | -1): number {
  const index = READING_SIZES.findIndex((option) => option >= size)
  const at = index === -1 ? READING_SIZES.length - 1 : index
  return READING_SIZES[Math.min(READING_SIZES.length - 1, Math.max(0, at + step))] ?? size
}

function readStored(): ReadingLook {
  try {
    return parseReadingLook(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return DEFAULT_READING_LOOK
  }
}

export const useReadingLook = create<{
  look: ReadingLook
  setLook: (patch: Partial<ReadingLook>) => void
}>((set, get) => ({
  look: typeof window === 'undefined' ? DEFAULT_READING_LOOK : readStored(),
  setLook: (patch) => {
    const look = { ...get().look, ...patch }
    set({ look })
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(look))
    } catch {
      // Storage full or off: the look still applies until the app quits.
    }
  }
}))
