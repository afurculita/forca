// Forca fork: what Forca does when the Google page asks (fleet/plans/essential-sites.md, step 3,
// LOCAL-397): open a result in a background tab, peek at it in a split beside the results (the
// same split is reused while you move), keep or close the peek, and remember hidden sites.
import { useAppStore } from '@/store/index'
import { webviewRegistry } from '@/components/browser-pane/host-guest/webview-registry'
import { ownWorkspaceValues } from '@/lib/workspace/ownership/own-workspace-entries'
import { useGoogleHiddenSites } from './google-hidden-sites'
import { readGoogleMessage } from './google-script'

type Peek = { tabId: string; pageId: string | null }
/** The open peek split of each Google page. */
const peeks = new Map<string, Peek>()

function worktreeOf(pageId: string): string | null {
  for (const pages of ownWorkspaceValues(useAppStore.getState().browserPagesByWorkspace)) {
    const page = pages.find((candidate) => candidate.id === pageId)
    if (page) {
      return page.worktreeId
    }
  }
  return null
}

function tabIsOpen(worktreeId: string, tabId: string): boolean {
  const tabs = useAppStore.getState().browserTabsByWorktree[worktreeId] ?? []
  return tabs.some((tab) => tab.id === tabId)
}

function peek(pageId: string, worktreeId: string, url: string): void {
  const open = peeks.get(pageId)
  if (open && tabIsOpen(worktreeId, open.tabId)) {
    const webview = open.pageId ? webviewRegistry.get(open.pageId) : undefined
    if (webview) {
      void webview.loadURL(url).catch(() => undefined)
      return
    }
    useAppStore.getState().closeBrowserTab(open.tabId)
  }
  const state = useAppStore.getState()
  const sourceGroupId = state.activeGroupIdByWorktree[worktreeId]
  // Shown beside the results without taking focus, so the keys keep moving through the results.
  const tab = state.createBrowserTab(worktreeId, url, {
    activate: false,
    showInGroup: true,
    ...(sourceGroupId ? { split: { sourceGroupId, splitDirection: 'right' as const } } : {})
  })
  peeks.set(pageId, { tabId: tab.id, pageId: tab.activePageId ?? null })
}

export function onGooglePageMessage(pageId: string, line: string): void {
  const message = readGoogleMessage(line)
  if (!message) {
    return
  }
  if (message.type === 'hide') {
    useGoogleHiddenSites.getState().hide(message.site)
    return
  }
  if (message.type === 'unhide') {
    useGoogleHiddenSites.getState().unhide(message.site)
    return
  }
  const worktreeId = worktreeOf(pageId)
  if (!worktreeId) {
    return
  }
  const state = useAppStore.getState()
  if (message.type === 'background') {
    state.createBrowserTab(worktreeId, message.url, { activate: false })
  } else if (message.type === 'peek') {
    peek(pageId, worktreeId, message.url)
  } else {
    const open = peeks.get(pageId)
    peeks.delete(pageId)
    if (!open || !tabIsOpen(worktreeId, open.tabId)) {
      return
    }
    if (message.type === 'peek-close') {
      state.closeBrowserTab(open.tabId)
    } else {
      state.setActiveBrowserTab(open.tabId, worktreeId)
    }
  }
}
