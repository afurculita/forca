import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import type { TabGroupWorktreeSnapshot } from '@/components/tab-group/workspace-model/useTabGroupItemProjections'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  foldRoomSplit,
  leftPaneChat,
  sideHasOwnTab,
  type ChatRoomView,
  type ChatSideView
} from './chat-room-model'
import { isChatKey } from './tab-owner-model'
import { useChatRooms } from './chat-room-store'
import { useChatOpenTabIds } from './tab-owner-store'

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
 * Strip seam: the right room pane's strip shows only the own tabs of the chat on the left, room or
 * plain chat. Other chats' tabs stay in the pane (so pages keep their webviews) but are left out.
 */
export function useChatRoomStripTabs(
  worktreeId: string,
  groupId: string,
  state: TabGroupWorktreeSnapshot
): TabGroupWorktreeSnapshot {
  const view = useChatSideView(worktreeId)
  const isRight = view?.right === groupId
  const owned = useChatOpenTabIds(worktreeId, isRight && view ? view.chat : null)
  return useMemo(() => {
    if (!isRight) {
      return state
    }
    const keep = new Set(owned)
    return {
      ...state,
      groupTabs: state.groupTabs.filter((tab) => keep.has(tab.id)),
      groups: state.groups.map((group) =>
        group.id === groupId
          ? { ...group, tabOrder: group.tabOrder.filter((id) => keep.has(id)) }
          : group
      )
    }
  }, [groupId, isRight, owned, state])
}

/** The chat on the left whose side is folded: the right pane holds none of its own tabs. Else null. */
export function useFoldedChatSide(worktreeId: string): ChatSideView | null {
  const view = useChatSideView(worktreeId)
  const owned = useChatOpenTabIds(worktreeId, view?.chat ?? null)
  const hasOwnTab = useAppStore((state) =>
    view
      ? sideHasOwnTab(
          state.groupsByWorktree[worktreeId]?.find((group) => group.id === view.right),
          owned
        )
      : true
  )
  return view && !hasOwnTab ? view : null
}

/**
 * Layout seam for TabGroupSplitNodeTree: while the chat on the left (room or plain chat) has none
 * of its own tabs on the right, the split is drawn as the chat pane alone, at full width. The right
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
