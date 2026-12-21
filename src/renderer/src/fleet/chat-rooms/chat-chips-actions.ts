import type { AppState } from '@/store/types'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import { dispatchWorkspaceTabCommand } from '@/lib/workspace/tabs/workspace-tab-commands'

/** Closes an open tab the same way its strip's × and ⌘W do (room-tab-close.ts). */
export function closeChipTab(worktreeId: string, tabId: string): void {
  dispatchWorkspaceTabCommand({ type: 'close', target: { kind: 'tab', worktreeId, tabId } })
}

export function relativeToWorkspace(state: AppState, worktreeId: string, filePath: string): string {
  const root = findWorktreeById(state, worktreeId)?.path.replace(/[\\/]+$/, '')
  if (root && (filePath.startsWith(`${root}/`) || filePath.startsWith(`${root}\\`))) {
    return filePath.slice(root.length + 1)
  }
  return filePath
}
