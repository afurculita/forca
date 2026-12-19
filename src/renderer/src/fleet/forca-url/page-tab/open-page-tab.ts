// Forca fork (FOR-430): a forca:// link to Tasks, Memory, Focus, Links, Skills, Automations or
// Plugins opens the page as a tab in the workspace on screen, one tab per page (like Chrome's
// chrome://settings). With no workspace on screen the page opens full window as before.
import { useSyncExternalStore } from 'react'
import { activateBrowserWorkspaceTab } from '@/lib/browser/workspace/browser-workspace-tab-activation'
import { useAppStore } from '@/store'
import { forcaTabPageId, forcaTabPageOf } from './forca-page-tab'
import { setPageTabAddress } from './page-tab-address'

/** True when a workspace is on screen to hold the tab. */
export function canOpenPageTab(): boolean {
  return useAppStore.getState().activeWorktreeId !== null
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

function remountPageTab(pageId: string): void {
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
export function openForcaPageTab(url: string): boolean {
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
  if (!activateBrowserWorkspaceTab({ worktreeId, workspaceId: existing.id })) {
    state.setActiveBrowserTab(existing.id, worktreeId)
  }
  const page = state.browserPagesByWorkspace[existing.id]?.find(
    (entry) => entry.id === existing.pageId
  )
  if (page && page.url !== url) {
    setPageTabAddress(existing.pageId, url)
    remountPageTab(existing.pageId)
  }
  return true
}
