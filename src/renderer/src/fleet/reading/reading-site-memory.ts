// Forca fork: per-site memory for reading mode (fleet/plans/reading-mode.md, rule 5 and step 3). The
// remembered sites live in localStorage only. Leaving a page while in the view keeps its site;
// leaving the view on purpose stops it opening by itself. A page the person left on purpose is not
// opened again by itself until its address changes.
import { create } from 'zustand'
import { useAppStore } from '@/store/index'
import type { ReadingShape } from '../../../../shared/fleet/reading/reading-plan'
import {
  READING_SITES_KEY,
  stopAutoOpen,
  forgetSite,
  leaveKeepsSite,
  parseReadingSites,
  readingSiteKey,
  rememberSite,
  setSiteShape,
  type ReadingLeave,
  type ReadingSites
} from './reading-sites'
import { useReading } from './reading-store'

function readStored(): ReadingSites {
  try {
    return parseReadingSites(window.localStorage.getItem(READING_SITES_KEY))
  } catch {
    return {}
  }
}

type SitesState = {
  sites: ReadingSites
  update: (change: (sites: ReadingSites) => ReadingSites) => void
}

export const useReadingSites = create<SitesState>((set, get) => ({
  sites: typeof window === 'undefined' ? {} : readStored(),
  update: (change) => {
    const sites = change(get().sites)
    if (sites === get().sites) {
      return
    }
    set({ sites })
    try {
      window.localStorage.setItem(READING_SITES_KEY, JSON.stringify(sites))
    } catch {
      // Storage full or off: the memory still works until the app quits.
    }
  }
}))

export function rememberReadingSite(host: string): void {
  useReadingSites.getState().update((sites) => rememberSite(sites, host, Date.now()))
}

/** The site stops opening in the view by itself; its "Show as" pick stays until "Auto". */
export function forgetReadingSite(host: string): void {
  useReadingSites.getState().update((sites) => stopAutoOpen(sites, host))
}

/** Settings › Browser: the site is forgotten, with its "Show as" pick. */
export function dropReadingSite(host: string): void {
  useReadingSites.getState().update((sites) => forgetSite(sites, host))
}

/** Settings › Browser: every site is forgotten. */
export function dropAllReadingSites(): void {
  useReadingSites.getState().update((sites) => (Object.keys(sites).length > 0 ? {} : sites))
}

/** The "Show as" pick for the site of `url`; null goes back to the agent's choice. */
export function pickReadingSiteShape(url: string, shape: ReadingShape | null): void {
  const host = readingSiteKey(url)
  if (host) {
    useReadingSites.getState().update((sites) => setSiteShape(sites, host, shape, Date.now()))
  }
}

/** The kept "Show as" pick for the site of `url`. */
export function readingSiteShape(url: string): ReadingShape | undefined {
  const host = readingSiteKey(url)
  return host ? useReadingSites.getState().sites[host]?.shape : undefined
}

export function readingSiteRemembered(url: string): boolean {
  const host = readingSiteKey(url)
  return host ? useReadingSites.getState().sites[host]?.auto === true : false
}

/** Page id -> the address (without #) that already opened by itself or was left on purpose. */
const settled = new Map<string, string>()

export function withoutHash(url: string): string {
  const at = url.indexOf('#')
  return at === -1 ? url : url.slice(0, at)
}

/** The address of a browser page, or '' when it is gone. */
export function readingPageUrl(pageId: string): string {
  for (const pages of Object.values(useAppStore.getState().browserPagesByWorkspace)) {
    const page = pages.find((candidate) => candidate.id === pageId)
    if (page) {
      return page.url
    }
  }
  return ''
}

/** True once per page address: the view may open by itself now. */
export function claimAutoOpen(pageId: string, url: string): boolean {
  const address = withoutHash(url)
  if (settled.get(pageId) === address || !readingSiteRemembered(url)) {
    return false
  }
  settled.set(pageId, address)
  return true
}

/** Notes how an open view is being left, before it closes. */
export function noteReadingLeave(pageId: string, leave: ReadingLeave): void {
  const article = useReading.getState().open[pageId]
  const host = article ? readingSiteKey(article.url) : null
  if (!host) {
    return
  }
  if (leaveKeepsSite(leave)) {
    rememberReadingSite(host)
    return
  }
  forgetReadingSite(host)
  settled.set(pageId, withoutHash(readingPageUrl(pageId) || article?.url || ''))
}

let watching = false

/** A closed tab leaves its open view: the site is kept, and the view's state is dropped. */
export function watchClosedReadingPages(): void {
  if (watching) {
    return
  }
  watching = true
  useAppStore.subscribeKeys(['browserPagesByWorkspace'], (state) => {
    const open = Object.keys(useReading.getState().open)
    const known = [...settled.keys()]
    if (open.length === 0 && known.length === 0) {
      return
    }
    const alive = new Set(
      Object.values(state.browserPagesByWorkspace)
        .flat()
        .map((page) => page.id)
    )
    for (const pageId of open.filter((id) => !alive.has(id))) {
      noteReadingLeave(pageId, 'tab-closed')
      useReading.getState().hide(pageId)
    }
    for (const pageId of known.filter((id) => !alive.has(id))) {
      settled.delete(pageId)
    }
  })
}
