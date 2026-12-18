// Forca fork (fleet/plans/command-box.md, step 1): the saved web shortcuts, edited in
// Settings › Command box. Kept in localStorage like the other fleet settings stores.
import { create } from 'zustand'
import {
  DEFAULT_WEB_SHORTCUTS,
  normalizeKeyword,
  toWebShortcuts,
  webShortcutProblem,
  type WebShortcut,
  type WebShortcutProblem
} from './web-shortcuts'

const STORAGE_KEY = 'forca.commandBox.shortcuts.v1'

function read(): unknown {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as unknown) : null
  } catch {
    return null
  }
}

function write(shortcuts: readonly WebShortcut[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(shortcuts))
  } catch {
    // Full or blocked storage: the change lasts for this run only.
  }
}

export type WebShortcutDraft = Pick<WebShortcut, 'keyword' | 'name' | 'url' | 'opensIn' | 'spaceId'>

type WebShortcutsState = {
  shortcuts: WebShortcut[]
  /** Adds a shortcut of the user's own; returns what is wrong instead when it can't be saved. */
  add: (draft: WebShortcutDraft) => WebShortcutProblem | null
  /** Changes a shortcut; returns what is wrong instead when it can't be saved. */
  update: (id: string, draft: WebShortcutDraft) => WebShortcutProblem | null
  setHidden: (id: string, hidden: boolean) => void
  /** Deletes one of the user's own shortcuts; built-ins can only be hidden. */
  remove: (id: string) => void
  /** Built-in shortcuts go back to their defaults; the user's own stay. */
  restoreDefaults: () => void
}

function newId(): string {
  return `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function clean(draft: WebShortcutDraft): WebShortcutDraft {
  return {
    keyword: normalizeKeyword(draft.keyword),
    name: draft.name.trim(),
    url: draft.url.trim(),
    opensIn: draft.opensIn,
    spaceId: draft.spaceId
  }
}

export const useWebShortcuts = create<WebShortcutsState>((set, get) => {
  const save = (shortcuts: WebShortcut[]): void => {
    write(shortcuts)
    set({ shortcuts })
  }
  return {
    shortcuts: toWebShortcuts(read()),
    add: (draft) => {
      const shortcut: WebShortcut = {
        ...clean(draft),
        id: newId(),
        builtIn: false,
        hidden: false
      }
      const problem = webShortcutProblem(shortcut, get().shortcuts)
      if (!problem) {
        save([...get().shortcuts, shortcut])
      }
      return problem
    },
    update: (id, draft) => {
      const current = get().shortcuts.find((shortcut) => shortcut.id === id)
      if (!current) {
        return null
      }
      const next = { ...current, ...clean(draft) }
      const problem = webShortcutProblem(next, get().shortcuts)
      if (!problem) {
        save(get().shortcuts.map((shortcut) => (shortcut.id === id ? next : shortcut)))
      }
      return problem
    },
    setHidden: (id, hidden) =>
      save(
        get().shortcuts.map((shortcut) => (shortcut.id === id ? { ...shortcut, hidden } : shortcut))
      ),
    remove: (id) =>
      save(get().shortcuts.filter((shortcut) => shortcut.id !== id || shortcut.builtIn)),
    restoreDefaults: () =>
      save([
        ...DEFAULT_WEB_SHORTCUTS.map((shortcut) => ({ ...shortcut })),
        ...get().shortcuts.filter((shortcut) => !shortcut.builtIn)
      ])
  }
})
