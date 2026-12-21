// Forca fork (FOR-430): a forca:// link to Tasks, Memory, Focus, Links, Skills, Automations or
// Plugins opens the page as a tab in the workspace on screen, one tab per page (like Chrome's
// chrome://settings). With no workspace on screen the page opens full window as before.
import { useSyncExternalStore } from 'react'
import { activateBrowserWorkspaceTab } from '@/lib/browser/workspace/browser-workspace-tab-activation'
import { showRoomPage } from '../../chat-rooms/room-show'
import { useAppStore } from '@/store'
import { forcaTabPageId, forcaTabPageOf } from './forca-page-tab'
import { setPageTabAddress } from './page-tab-address'

/**
 * True when Forca pages open as tabs: a workspace is on screen to hold the tab, and the "Open
 * Forca pages full screen" setting is off (FOR-431).
 */
export function canOpenPageTab(): boolean {
  const state = useAppStore.getState()
  return state.activeWorktreeId !== null && state.settings?.openPagesFullScreen !== true
}

/** The workspace's open tab showing the same page as `url`, if any. */
function findPageTab(worktreeId: string, url: string): { id: string; pageId: string } | null {
  const wanted = forcaTabPageOf(url)
  if (!wanted) {
    return null
  }
  const state = useAppStore.getState()
  for (const tab of state.browserTabsByWorktree[worktreeId] ?? []) {
    const shown = forcaTabPageOf(tab.url)
    if (shown && forcaTabPageId(shown) === forcaTabPageId(wanted)) {
      const pageId = tab.activePageId ?? state.browserPagesByWorkspace[tab.id]?.[0]?.id ?? null
      return pageId ? { id: tab.id, pageId } : null
    }
  }
  return null
}

/** Remount counts per page tab: a link into an open tab starts its page afresh at the address. */
const mounts = new Map<string, number>()
const listeners = new Set<() => void>()

export function remountPageTab(pageId: string): void {
  mounts.set(pageId, (mounts.get(pageId) ?? 0) + 1)
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function usePageTabMount(pageId: string): number {
  return useSyncExternalStore(subscribe, () => mounts.get(pageId) ?? 0)
}

/**
 * Goes to the page's tab at `url`, or opens one. False when the address names no tab page or no
 * workspace is on screen.
 */
export function openForcaPageTab(url: string, options: { keepPlace?: boolean } = {}): boolean {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (!worktreeId || !forcaTabPageOf(url)) {
    return false
  }
  if (state.activeView !== 'terminal') {
    state.setActiveView('terminal')
  }
  const existing = findPageTab(worktreeId, url)
  if (!existing) {
    state.createBrowserTab(worktreeId, url, { activate: true })
    return true
  }
  // A room's page shows in its room (rooms-simplify.md rule 7).
  if (
    !showRoomPage(worktreeId, existing.id) &&
    !activateBrowserWorkspaceTab({ worktreeId, workspaceId: existing.id })
  ) {
    state.setActiveBrowserTab(existing.id, worktreeId)
  }
  const page = state.browserPagesByWorkspace[existing.id]?.find(
    (entry) => entry.id === existing.pageId
  )
  // keepPlace: the rail goes to the open tab as it is, like Chrome's chrome://settings button.
  if (page && page.url !== url && !options.keepPlace) {
    setPageTabAddress(existing.pageId, url)
    remountPageTab(existing.pageId)
  }
  return true
}

const RAIL_PAGE_URLS: Readonly<Record<string, string>> = {
  tasks: 'forca://tasks',
  memory: 'forca://memory',
  focus: 'forca://focus',
  automations: 'forca://automations',
  skills: 'forca://skills',
  plugins: 'forca://plugins',
  links: 'forca://links'
}

/**
 * A rail or sidebar button opens its page as a tab (FOR-431): the page's open tab as it is, or a
 * new one. False for pages that open full window (Artifacts, Mobile, Activity), with the "Open
 * Forca pages full screen" setting on, or with no workspace on screen.
 */
export function openRailPageAsTab(page: string): boolean {
  const url = RAIL_PAGE_URLS[page]
  return url !== undefined && canOpenPageTab() && openForcaPageTab(url, { keepPlace: true })
}
