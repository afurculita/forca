import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { liveTabTitle } from './chat-chips-model'
import { useLooseTrees } from './loose-tree-store'
import { branchLinks, branchLooseLinks, chatBranch } from './room-branch-model'
import { workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

/**
 * ⇱ on a room's row (fleet/plans/room-tree.md, step 7): the view and everything opened from it
 * leave the room and become a room of their own, with no chat yet. They keep their shape in the
 * Tabs list, where "Ask about this…" can give them a chat. The view stays on screen.
 */
export function moveBranchToNewRoom(worktreeId: string, chat: ChatKey, tabId: string): void {
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const branch = chatBranch(owners, chat, tabId)
  if (branch.length === 0) {
    return
  }
  const before = branchLinks(owners, branch)
  useLooseTrees.getState().addBranch(worktreeId, branchLooseLinks(owners, branch))
  useChatTabOwners.getState().releaseBranch(worktreeId, branch)
  const state = useAppStore.getState()
  const tab = (state.unifiedTabsByWorktree[worktreeId] ?? []).find((entry) => entry.id === tabId)
  if (tab) {
    // A view with no chat may show on a room's right side; this one stays where you were.
    state.activateTab(tabId, { worktreeId })
  }
  const title = tab ? liveTabTitle(tab, state.browserTabsByWorktree[worktreeId]) : ''
  toast.message(
    branch.length > 1
      ? translate(
          'fleet.chatRooms.branch.movedMany',
          '{{title}} and {{count}} more moved into a new room, listed in Tabs.',
          { title, count: branch.length - 1 }
        )
      : translate(
          'fleet.chatRooms.branch.moved',
          '{{title}} moved into a new room, listed in Tabs.',
          {
            title
          }
        ),
    {
      action: {
        label: translate('fleet.chatRooms.shared.undo', 'Undo'),
        onClick: () => undoMoveBranch(worktreeId, chat, before)
      }
    }
  )
}

/** Puts the branch back in its room, each view under its old parent. */
function undoMoveBranch(
  worktreeId: string,
  chat: ChatKey,
  before: ReturnType<typeof branchLinks>
): void {
  const open = new Set(
    (useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []).map((tab) => tab.id)
  )
  for (const { tabId, link } of before) {
    useLooseTrees.getState().drop(worktreeId, tabId)
    // A view closed or given to another chat since then stays where it is.
    const owners = useChatTabOwners.getState()
    if (open.has(tabId) && !workspaceOwners(owners.byWorkspace, worktreeId).links[tabId]) {
      owners.link(worktreeId, tabId, chat, link.by, { at: link.at, from: link.from ?? null })
    }
  }
}
