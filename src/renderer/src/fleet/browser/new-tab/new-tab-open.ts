import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { activateBrowserWorkspaceTab } from '@/lib/browser/workspace/browser-workspace-tab-activation'
import { showRoomPage } from '../../chat-rooms/room-show'

/** Opens `url` in a new browser tab in a split to the right of the pane in use. */
export function openUrlInSplit(worktreeId: string, url: string): void {
  const state = useAppStore.getState()
  const sourceGroupId = state.activeGroupIdByWorktree[worktreeId]
  state.createBrowserTab(worktreeId, url, {
    activate: true,
    ...(sourceGroupId ? { split: { sourceGroupId, splitDirection: 'right' as const } } : {})
  })
}

export function copyAddress(url: string): void {
  void window.api.ui.writeClipboardText(url).then(() => {
    toast.success(translate('fleet.browserNewTab.copied', 'Copied {{value}}', { value: url }))
  })
}

/** Jumps to a browser tab in another workspace: that workspace first, then the tab. */
export function goToWorkspaceTab(worktreeId: string, browserTabId: string): void {
  activateAndRevealWorktree(worktreeId)
  // A room's page shows in its room (rooms-simplify.md rule 7).
  if (showRoomPage(worktreeId, browserTabId)) {
    return
  }
  if (!activateBrowserWorkspaceTab({ worktreeId, workspaceId: browserTabId })) {
    useAppStore.getState().setActiveBrowserTab(browserTabId, worktreeId)
  }
}
