import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import type { TabGroupWorktreeSnapshot } from '@/components/tab-group/workspace-model/useTabGroupItemProjections'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  foldRoomSplit,
  leftPaneChat,
  chatSideTabIds,
  type ChatRoomView,
  type ChatSideView
} from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { useShallow } from '@/store/shallow'
import { isChatKey, workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

/** The room on screen in a workspace, or null. Re-renders only when the answer changes. */
export function useChatRoomView(worktreeId: string): ChatRoomView | null {
  const side = useChatSideView(worktreeId)
  return useMemo(() => {
    if (!side?.room) {
      return null
    }
    const { chat, chatTabId, left, right } = side
    return { worktreeId, chat, chatTabId, left, right }
  }, [side, worktreeId])
}

/**
 * The chat in the left room pane, room or not, or null. Re-renders only when the answer changes:
 * it reads this workspace's panes and the one chat's room flag, not the whole saved room map.
 */
export function useChatSideView(worktreeId: string): ChatSideView | null {
  const panes = useChatRooms((s) => s.panes[worktreeId])
  const key = useAppStore((state) => {
    const left = leftPaneChat(
      state.groupsByWorktree[worktreeId] ?? [],
      state.unifiedTabsByWorktree[worktreeId] ?? [],
      panes
    )
    return left ? `${left.chat}\0${left.chatTabId}\0${left.shownAsChat ? 1 : 0}` : ''
  })
  const [chat, chatTabId, shownAsChat] = key ? key.split('\0') : []
  const room = useChatRooms((s) => !!chat && isChatKey(chat) && s.rooms[chat]?.on === true)
  return useMemo(() => {
    if (!panes || !chat || !isChatKey(chat) || !chatTabId || (shownAsChat !== '1' && !room)) {
      return null
    }
    return { worktreeId, chat, chatTabId, left: panes.left, right: panes.right, room }
  }, [chat, chatTabId, panes, room, shownAsChat, worktreeId])
}

/**
 * The right-pane tabs the side of the chat on the left shows: its own, and those with no living
 * owner (see chatSideTabIds). Empty with no chat on the left.
 */
export function useChatSideTabIds(worktreeId: string, view: ChatSideView | null): string[] {
  const links = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).links)
  return useAppStore(
    useShallow((state) =>
      view
        ? chatSideTabIds({
            order:
              state.groupsByWorktree[worktreeId]?.find((group) => group.id === view.right)
                ?.tabOrder ?? [],
            tabs: state.unifiedTabsByWorktree[worktreeId] ?? [],
            links,
            chat: view.chat
          })
        : []
    )
  )
}

/**
 * Strip seam: the right room pane's strip shows only the tabs of the chat on the left, room or
 * plain chat, plus tabs with no living owner. Other chats' tabs stay in the pane (so pages keep
 * their webviews) but are left out.
 */
export function useChatRoomStripTabs(
  worktreeId: string,
  groupId: string,
  state: TabGroupWorktreeSnapshot
): TabGroupWorktreeSnapshot {
  const view = useChatSideView(worktreeId)
  const isRight = view?.right === groupId
  const shown = useChatSideTabIds(worktreeId, isRight ? view : null)
  return useMemo(() => {
    if (!isRight) {
      return state
    }
    const keep = new Set(shown)
    return {
      ...state,
      groupTabs: state.groupTabs.filter((tab) => keep.has(tab.id)),
      groups: state.groups.map((group) =>
        group.id === groupId
          ? { ...group, tabOrder: group.tabOrder.filter((id) => keep.has(id)) }
          : group
      )
    }
  }, [groupId, isRight, shown, state])
}

/**
 * The plain chat on the left whose side is folded: the right pane shows nothing for it. Else null.
 * A room never folds: its empty side says "Nothing open yet" (ChatRoomEmptySide), so a new room
 * looks like a room from the start.
 */
export function useFoldedChatSide(worktreeId: string): ChatSideView | null {
  const view = useChatSideView(worktreeId)
  const shownCount = useChatSideTabIds(worktreeId, view).length
  return view && !view.room && shownCount === 0 ? view : null
}

/** The room on screen whose right side has nothing to show yet. Else null. */
export function useEmptyChatRoomSide(worktreeId: string): ChatSideView | null {
  const view = useChatSideView(worktreeId)
  const shownCount = useChatSideTabIds(worktreeId, view).length
  return view?.room && shownCount === 0 ? view : null
}

/**
 * Layout seam for TabGroupSplitNodeTree: while the plain chat on the left has nothing
 * to show on the right, the split is drawn as the chat pane alone, at full width. The right
 * pane stays in main's layout (other chats' tabs keep their pages) and comes back with the chat's
 * first tab there.
 */
export function useChatRoomShownLayout(
  worktreeId: string,
  layout: TabGroupLayoutNode
): TabGroupLayoutNode {
  const folded = useFoldedChatSide(worktreeId)
  const left = folded?.left
  const right = folded?.right
  return useMemo(
    () => (left && right ? foldRoomSplit(layout, { left, right }) : layout),
    [layout, left, right]
  )
}
