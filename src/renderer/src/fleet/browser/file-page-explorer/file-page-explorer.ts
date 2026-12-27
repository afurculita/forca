import { useEffect, useRef } from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { getRelativePathInsideRoot } from '@/lib/path'
import { browserFileUrlToAbsolutePath } from '@/components/browser-pane/describe-page/browser-artifact-upload'
import { getConnectionIdFromState } from '@/lib/workspace/ownership/connection-owner-resolution'
import { getRuntimeTargetForWorktreeOwner } from '@/lib/files/access/file-owner-runtime-target'

// Same check as browser-file-editor-open's; importing that file pulls the file opener into the boot load.
function canOpenBrowserFileInWorkspaceEditor(state: AppState, worktreeId: string): boolean {
  return (
    getConnectionIdFromState(state, worktreeId) === null &&
    getRuntimeTargetForWorktreeOwner(state, worktreeId)?.kind === 'local'
  )
}

/** The disk path of a file:// page when the workspace's Explorer can show it, else null. */
export function filePageInExplorer(
  state: AppState,
  worktreeId: string,
  url: string | null | undefined
): string | null {
  const filePath = url ? browserFileUrlToAbsolutePath(url) : null
  if (!filePath || !canOpenBrowserFileInWorkspaceEditor(state, worktreeId)) {
    return null
  }
  const root = state.getKnownWorktreeById(worktreeId)?.path ?? null
  return getRelativePathInsideRoot(filePath, root) === null ? null : filePath
}

/** Opens the Explorer on the file, expanding its folders, like Source Control's reveal. */
export function showFilePageInExplorer(worktreeId: string, filePath: string): void {
  useAppStore.getState().revealInExplorer(worktreeId, filePath)
}

/**
 * While the Explorer is on screen, it follows the active file:// page the way it follows the
 * active editor file: select the row and expand its folders, with no flash.
 */
export function useExplorerFollowsFilePage(
  activeWorktreeId: string | null,
  displayRootPath: string | null
): void {
  const filePath = useAppStoreFields(
    ['activeTabType', 'activeBrowserTabId', 'browserTabsByWorktree'],
    (state) => {
      if (!activeWorktreeId || state.activeTabType !== 'browser' || !state.activeBrowserTabId) {
        return null
      }
      const page = state.browserTabsByWorktree[activeWorktreeId]?.find(
        (entry) => entry.id === state.activeBrowserTabId
      )
      return page?.url?.startsWith('file:') ? browserFileUrlToAbsolutePath(page.url) : null
    }
  )
  const followedRef = useRef<string | null>(null)
  useEffect(() => {
    const key = filePath && activeWorktreeId ? `${activeWorktreeId}\n${filePath}` : null
    if (key === followedRef.current) {
      return
    }
    followedRef.current = key
    if (!key || !filePath || !activeWorktreeId) {
      return
    }
    const state = useAppStore.getState()
    if (
      state.pendingExplorerReveal ||
      getRelativePathInsideRoot(filePath, displayRootPath) === null ||
      !canOpenBrowserFileInWorkspaceEditor(state, activeWorktreeId)
    ) {
      return
    }
    useAppStore.setState({
      pendingExplorerReveal: {
        worktreeId: activeWorktreeId,
        filePath,
        requestId: Date.now(),
        flash: false
      }
    })
  }, [activeWorktreeId, displayRootPath, filePath])
}
