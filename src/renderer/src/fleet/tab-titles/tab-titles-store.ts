// Forca fork: short AI names for the sidebar's open tabs. Names are kept by what the tab shows (its
// "key"), saved across restarts, so a tab is named once and again only when it shows something new.
import { create } from 'zustand'

const STORAGE_KEY = 'forca.tabTitles.v2'
// v1 named terminals after their output ("Next.js dev server response times"). Its page and file
// names are kept; its terminal names are dropped so they are asked again with the better prompt.
const OLD_STORAGE_KEY = 'forca.tabTitles.v1'
const MAX_SAVED = 800

type TabTitlesState = {
  /** The name for each tab key. */
  byKey: Record<string, string>
}

function readSaved(): unknown {
  const current = localStorage.getItem(STORAGE_KEY)
  if (current !== null) {
    return JSON.parse(current)
  }
  const old: unknown = JSON.parse(localStorage.getItem(OLD_STORAGE_KEY) ?? '{}')
  localStorage.removeItem(OLD_STORAGE_KEY)
  if (!old || typeof old !== 'object' || Array.isArray(old)) {
    return {}
  }
  return Object.fromEntries(Object.entries(old).filter(([key]) => !key.startsWith('terminal|')))
}

function load(): Record<string, string> {
  try {
    const saved: unknown = readSaved()
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
      return {}
    }
    return Object.fromEntries(
      Object.entries(saved).filter((entry): entry is [string, string] => {
        return typeof entry[1] === 'string' && entry[1].length > 0
      })
    )
  } catch {
    return {}
  }
}

export const useTabTitles = create<TabTitlesState>(() => ({ byKey: load() }))

/** Saves new names. The oldest go first once there are too many. */
export function saveTabTitles(titles: Readonly<Record<string, string>>): void {
  if (Object.keys(titles).length === 0) {
    return
  }
  const merged = { ...useTabTitles.getState().byKey }
  for (const [key, title] of Object.entries(titles)) {
    // Re-adding moves the key to the end, so the trim below drops the least recent.
    delete merged[key]
    merged[key] = title
  }
  const keys = Object.keys(merged)
  const byKey =
    keys.length > MAX_SAVED
      ? Object.fromEntries(keys.slice(-MAX_SAVED).map((key) => [key, merged[key] as string]))
      : merged
  useTabTitles.setState({ byKey })
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(byKey))
  } catch {
    // Full storage only costs a re-ask after a restart.
  }
}
