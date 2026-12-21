import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { openNewTerminalTabInWorkspace } from '@/store/terminals/tabs/creation/terminal-active-workspace-creation'
import { translate } from '@/i18n/i18n'
import { useLooseTrees } from './loose-tree-store'
import { declareNewTab, fitsKind } from './room-placement'
import type { ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

// Forca fork (fleet/plans/room-tree.md, step 6): what is opened from a view no chat owns sits
// under it in Tabs. Where it goes is placeNewTab's rule (room-placement-model.ts).

/** + on a Tabs row: a new page or terminal in the view's pane, under that view. */
export function openFromView(
  worktreeId: string,
  parentTabId: string,
  kind: 'browser' | 'terminal'
) {
  const state = useAppStore.getState()
  const parent = (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
    (tab) => tab.id === parentTabId
  )
  if (!parent) {
    return
  }
  const release = declareNewTab(worktreeId, { from: 'tabs-plus', parentTabId }, fitsKind(kind))
  if (kind === 'terminal') {
    void openNewTerminalTabInWorkspace(useAppStore.getState, worktreeId, parent.groupId).catch(
      release
    )
    return
  }
  void state.openNewBrowserTabInActiveWorkspace(parent.groupId).catch((error: unknown) => {
    release()
    toast.error(
      error instanceof Error
        ? error.message
        : translate('fleet.chatRooms.newPageFailed', 'Could not open a new page')
    )
  })
}

/**
 * "Let it act" made a chat for `rootId`, and the chat owns it now. The views opened under it join
 * the chat too, as flat tabs of its room.
 */
export function moveLooseTreeIntoChat(worktreeId: string, rootId: string, chat: ChatKey): void {
  const owners = useChatTabOwners.getState()
  for (const view of useLooseTrees.getState().take(worktreeId, rootId)) {
    owners.link(worktreeId, view.tabId, chat, 'user', { at: view.at })
  }
}
