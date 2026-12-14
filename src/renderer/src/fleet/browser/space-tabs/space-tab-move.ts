import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { activateBrowserWorkspaceTab } from '@/lib/browser/workspace/browser-workspace-tab-activation'
import type { SpaceId } from '../../spaces/spaces-model'
import { openInSpace } from './space-tabs'

type TabRef = { id: string; url: string; title: string }

/**
 * Upstream cannot move a browser tab between workspaces, so a move opens the same page in the
 * target and closes the old tab. Back history stays behind; the menu says so.
 */
export async function moveTabToSpace(tab: TabRef, space: SpaceId, name: string): Promise<void> {
  if (await openInSpace(space, tab.url)) {
    useAppStore.getState().closeBrowserTab(tab.id, { preserveWorktreeSelection: true })
    toast.success(`Moved “${tab.title || tab.url}” to ${name}.`)
  }
}

/** Into a workspace of this space, so agents there can use the page. */
export function moveTabToWorkspace(tab: TabRef, worktreeId: string, name: string): void {
  const state = useAppStore.getState()
  const created = state.createBrowserTab(worktreeId, tab.url, { browserRuntimeEnvironmentId: null })
  if (!created) {
    return
  }
  state.closeBrowserTab(tab.id, { preserveWorktreeSelection: true })
  activateAndRevealWorkspace(worktreeId)
  activateBrowserWorkspaceTab({ worktreeId, workspaceId: created.id })
  toast.success(`“${tab.title || tab.url}” is now a tab of ${name}.`)
}
