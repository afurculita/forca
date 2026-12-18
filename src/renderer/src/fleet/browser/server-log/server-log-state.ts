import { useSyncExternalStore } from 'react'

// Forca fork (LOCAL-264): whether each browser tab shows its server log under the page, open or
// folded to its header, and how tall the log is. Saved in this window's localStorage.

export type ServerLogView = 'open' | 'folded'

type Saved = { views: Record<string, ServerLogView>; height: number }

const STORAGE_KEY = 'forca.serverLog.v1'
const MAX_TABS = 200
export const SERVER_LOG_DEFAULT_HEIGHT = 220
export const SERVER_LOG_MIN_HEIGHT = 80
const listeners = new Set<() => void>()
let cache: Saved | null = null

function isView(value: unknown): value is ServerLogView {
  return value === 'open' || value === 'folded'
}

function read(): Saved {
  if (cache) {
    return cache
  }
  const next: Saved = { views: {}, height: SERVER_LOG_DEFAULT_HEIGHT }
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')
    if (typeof parsed === 'object' && parsed !== null) {
      const saved: { views?: unknown; height?: unknown } = parsed
      if (typeof saved.height === 'number' && saved.height >= SERVER_LOG_MIN_HEIGHT) {
        next.height = saved.height
      }
      if (typeof saved.views === 'object' && saved.views !== null) {
        for (const [tabId, view] of Object.entries(saved.views)) {
          if (isView(view)) {
            next.views[tabId] = view
          }
        }
      }
    }
  } catch {
    // Unreadable: start with no logs shown.
  }
  cache = next
  return next
}

function write(next: Saved): void {
  cache = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage full or blocked: the choice lasts until the window closes.
  }
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Shows the log open, folds it to its header, or hides it (null) for browser tab `tabId`. */
export function setServerLogView(tabId: string, view: ServerLogView | null): void {
  const saved = read()
  const views = { ...saved.views }
  delete views[tabId]
  if (view) {
    views[tabId] = view
  }
  // The newest choices are kept; the oldest tabs fall off.
  const kept = Object.fromEntries(Object.entries(views).slice(-MAX_TABS))
  write({ ...saved, views: kept })
}

/** Shows the log open, or hides it when it is open (the pill's hover row and ⌘K). */
export function toggleServerLog(tabId: string): void {
  setServerLogView(tabId, read().views[tabId] === 'open' ? null : 'open')
}

export function setServerLogHeight(height: number): void {
  write({ ...read(), height: Math.max(SERVER_LOG_MIN_HEIGHT, Math.round(height)) })
}

export function useServerLogView(tabId: string): ServerLogView | null {
  return useSyncExternalStore(subscribe, () => read().views[tabId] ?? null)
}

export function useServerLogHeight(): number {
  return useSyncExternalStore(subscribe, () => read().height)
}
