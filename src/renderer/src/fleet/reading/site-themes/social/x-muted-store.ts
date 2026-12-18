// Forca fork: the X mute list (fleet/plans/essential-sites.md, "X reading tools", FOR-456). Words,
// #topics, or @handle for that person's reposts. Kept in localStorage on this computer, one entry
// per word, so windows editing at once keep each other's words (like google-hidden-sites.ts).
import { create } from 'zustand'
import { createSharedLocalJson } from '../../../shared-local-json/shared-local-json'

export type XMuted = { words: Record<string, number> }

const HANDLE = /^@[a-z0-9_]{1,15}$/

/** The entry as it is kept (trimmed, lower case, single spaces), or null when it is not one. */
export function normalizeXMuteEntry(raw: string): string | null {
  const entry = raw.trim().replace(/\s+/g, ' ').toLowerCase()
  if (entry.length === 0 || entry.length > 60) {
    return null
  }
  if (entry.startsWith('@')) {
    return HANDLE.test(entry) ? entry : null
  }
  return entry === '#' ? null : entry
}

export function parseXMuted(raw: unknown): XMuted {
  const words: Record<string, number> = {}
  if (typeof raw === 'object' && raw !== null && 'words' in raw) {
    const stored: unknown = raw.words
    if (typeof stored === 'object' && stored !== null) {
      for (const [word, at] of Object.entries(stored)) {
        if (normalizeXMuteEntry(word) === word && typeof at === 'number') {
          words[word] = at
        }
      }
    }
  }
  return { words }
}

/** The muted entries, oldest first, as the page script takes them. */
export function xMutedList(words: Record<string, number>): string[] {
  return Object.entries(words)
    .sort((a, b) => a[1] - b[1])
    .map(([word]) => word)
}

type State = XMuted & {
  /** Adds an entry; false when it is not a valid entry. */
  add: (raw: string) => boolean
  remove: (word: string) => void
}

const shared = createSharedLocalJson({
  key: 'forca.x.muted.v1',
  parse: parseXMuted,
  delayMs: 300,
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'words')
})

export const useXMuted = create<State>((set, get) => ({
  ...shared.load(),
  add: (raw) => {
    const word = normalizeXMuteEntry(raw)
    if (word === null) {
      return false
    }
    if (get().words[word] === undefined) {
      set({ words: { ...get().words, [word]: Date.now() } })
      shared.save()
    }
    return true
  },
  remove: (word) => {
    if (get().words[word] !== undefined) {
      const next = { ...get().words }
      delete next[word]
      set({ words: next })
      shared.save()
    }
  }
}))

shared.connect(
  () => ({ words: useXMuted.getState().words }),
  (value) => useXMuted.setState(value)
)
