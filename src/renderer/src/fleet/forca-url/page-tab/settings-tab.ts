// Forca fork (FOR-429): Settings opens as one tab in the workspace on screen, at
// forca://settings, and the tab's address follows the section in view (fleet/plans/forca-urls.md).
import { activateBrowserWorkspaceTab } from '@/lib/browser/workspace/browser-workspace-tab-activation'
import { useAppStore } from '@/store'
import { forcaTabPageOf } from './forca-page-tab'

export const FORCA_SETTINGS_URL = 'forca://settings'

/** The open Settings tab in a workspace, if any. */
export function findSettingsTab(worktreeId: string): string | null {
  const tabs = useAppStore.getState().browserTabsByWorktree[worktreeId] ?? []
  return tabs.find((tab) => forcaTabPageOf(tab.url)?.kind === 'settings')?.id ?? null
}

/**
 * Goes to the workspace's Settings tab, or opens one. False when no workspace is on screen, so
 * Settings opens full window as before.
 */
export function openSettingsTab(): boolean {
  const state = useAppStore.getState()
  const worktreeId = state.activeWorktreeId
  if (!worktreeId) {
    return false
  }
  if (state.activeView !== 'terminal') {
    state.setActiveView('terminal')
  }
  const existing = findSettingsTab(worktreeId)
  if (existing) {
    if (!activateBrowserWorkspaceTab({ worktreeId, workspaceId: existing })) {
      state.setActiveBrowserTab(existing, worktreeId)
    }
    return true
  }
  state.createBrowserTab(worktreeId, FORCA_SETTINGS_URL, { activate: true })
  return true
}

export {
  closePageTab as closeSettingsTab,
  showPageTabAddress as showSettingsAddress,
  wrotePageTabAddress as wroteSettingsAddress
} from './page-tab-address'
