import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import { useShallow } from '@/store/shallow'
import type { TabGroupWorktreeSnapshot } from '@/components/tab-group/workspace-model/useTabGroupItemProjections'
import { chatRoomView, type ChatRoomView } from './chat-room-model'
import { isChatKey } from './tab-owner-model'
import { useChatRooms } from './chat-room-store'
import { useChatOpenTabIds } from './tab-owner-store'

/** The room on screen in a workspace, or null. Re-renders only when the answer changes. */
export function useChatRoomView(worktreeId: string): ChatRoomView | null {
  const data = useChatRooms(useShallow((s) => ({ rooms: s.rooms, panes: s.panes })))
  const key = useAppStore((state) => {
    const view = chatRoomView(state, data, worktreeId)
    return view ? `${view.chat}\0${view.chatTabId}\0${view.left}\0${view.right}` : ''
  })
  return useMemo(() => {
    if (!key) {
      return null
    }
    const [chat, chatTabId, left, right] = key.split('\0')
    return chat && isChatKey(chat) && chatTabId && left && right
      ? { worktreeId, chat, chatTabId, left, right }
      : null
  }, [key, worktreeId])
}

/**
 * Strip seam: in a room's right pane the strip shows only the room's own tabs. Other rooms' tabs
 * stay in the pane (so pages keep their webviews) but are left out of its strip.
 */
export function useChatRoomStripTabs(
  worktreeId: string,
  groupId: string,
  state: TabGroupWorktreeSnapshot
): TabGroupWorktreeSnapshot {
  const view = useChatRoomView(worktreeId)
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
