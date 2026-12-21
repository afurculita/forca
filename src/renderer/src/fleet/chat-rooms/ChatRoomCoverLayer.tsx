import { useMemo } from 'react'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import { useChatRooms } from './chat-room-store'
import type { ChatRoomView } from './chat-room-model'
import { useChatOpenTabIds } from './tab-owner-store'
import {
  useChatRoomView,
  useChatSideView,
  useEmptyChatRoomSide,
  useFoldedChatSide
} from './use-chat-room-view'
import { ownPanesShown, screenDrawing, screenFromFocus } from './screen-model'
import { screenPanesFrom } from './screen-state'
import { useScreens } from './screen-store'
import { ChatRoomAllTabs } from './ChatRoomAllTabs'
import { ChatRoomEmptySide } from './ChatRoomEmptySide'

/**
 * Overlay seam: the all-tabs view, or "Nothing open yet" for an empty room, over a room's right
 * pane (placed by its CSS anchor, like upstream's browser overlays). While the room's side is folded, a zero-size stand-in carries the
 * right pane's anchor, so pages and terminals still in that pane draw nowhere instead of over the chat.
 * The same goes while the room's view is hidden ("Hide the view": only the chat shows).
 */
export function ChatRoomCoverLayer({
  worktreeId,
  isVisible
}: {
  worktreeId: string
  isVisible: boolean
}): React.JSX.Element | null {
  const view = useChatRoomView(worktreeId)
  const folded = useFoldedChatSide(worktreeId)
  const empty = useEmptyChatRoomSide(worktreeId)
  // "Hide the view" takes the right pane out of the layout; a cover anchored to it would land
  // over the chat, so the stand-in anchor keeps it (and the pane's pages) drawing nowhere.
  const hidden = useChatRooms((s) => s.sideOnly[worktreeId] === 'chat')
  // While the screen shows the person's own panes, the room's right pane is not drawn, so its
  // anchor is gone and the cover would fall back to a small box at the top left.
  const emptyLeftOut = useIsLeftOutByOwnScreen(worktreeId, empty?.right)
  if (folded) {
    return <FoldedSideAnchor groupId={folded.right} />
  }
  const hiddenRight = hidden ? (view?.right ?? empty?.right) : undefined
  if (hiddenRight) {
    return <FoldedSideAnchor groupId={hiddenRight} />
  }
  if (isVisible && empty && !emptyLeftOut) {
    // Over the right pane, so another chat's page still in that pane stays out of sight.
    return (
      <AnchoredCover groupId={empty.right} kind="empty">
        <ChatRoomEmptySide worktreeId={worktreeId} />
      </AnchoredCover>
    )
  }
  return isVisible && view ? <ChatRoomCover view={view} /> : null
}

/**
 * Whether the screen shows the person's own panes and leaves this room pane out, the same rule
 * useChatRoomShownLayout draws by. Only then is the pane's anchor gone. A split, the room alone or
 * the whole layout all keep the pane, so the cover must still hide other rooms' pages there.
 */
function useIsLeftOutByOwnScreen(worktreeId: string, groupId: string | undefined): boolean {
  const side = useChatSideView(worktreeId)
  const screen = useScreens((s) => s.screens[worktreeId])
  return useAppStoreFields(['layoutByWorktree', 'activeGroupIdByWorktree'], (state) => {
    if (!groupId || !side || screen?.kind === 'split') {
      return false
    }
    const panes = screenPanesFrom(state.layoutByWorktree[worktreeId], {
      left: side.left,
      right: side.right,
      chat: side.chat
    })
    const current = screen ?? screenFromFocus(panes, state.activeGroupIdByWorktree[worktreeId])
    if (screenDrawing(current, panes) !== 'own') {
      return false
    }
    const own = ownPanesShown(current, panes)
    return own ? !own.includes(groupId) : panes.roomPanes.includes(groupId)
  })
}

/** A cover placed over a pane's body by its CSS anchor, like upstream's browser overlays. */
function AnchoredCover({
  groupId,
  kind,
  children
}: {
  groupId: string
  kind: string
  children: React.ReactNode
}): React.JSX.Element {
  const anchor = tabGroupBodyAnchorName(groupId)
  const style = useMemo<React.CSSProperties>(
    () => ({
      position: 'absolute',
      positionAnchor: anchor,
      top: `anchor(${anchor} top)`,
      left: `anchor(${anchor} left)`,
      width: `anchor-size(${anchor} width)`,
      height: `anchor-size(${anchor} height)`,
      zIndex: 30
    }),
    [anchor]
  )
  return (
    <div
      data-chat-room-cover={kind}
      className="flex flex-col overflow-hidden bg-background"
      style={style}
    >
      {children}
    </div>
  )
}

function FoldedSideAnchor({ groupId }: { groupId: string }): React.JSX.Element {
  const style = useMemo<React.CSSProperties>(
    // In flow, not absolute: an absolute anchor must come before the overlays that use it.
    () => ({ anchorName: tabGroupBodyAnchorName(groupId), width: 0, height: 0, flex: 'none' }),
    [groupId]
  )
  return <div aria-hidden data-chat-room-folded={groupId} style={style} />
}

function ChatRoomCover({ view }: { view: ChatRoomView }): React.JSX.Element | null {
  const owned = useChatOpenTabIds(view.worktreeId, view.chat)
  const live = useAppStoreKey('unifiedTabsByWorktree', (byWorktree) => {
    const tabs = byWorktree[view.worktreeId] ?? []
    return owned.filter((id) => tabs.some((tab) => tab.id === id)).join('\0')
  })
  const liveIds = useMemo(() => (live ? live.split('\0') : []), [live])
  const activeRight = useAppStoreKey(
    'groupsByWorktree',
    (groupsByWorktree) =>
      groupsByWorktree[view.worktreeId]?.find((group) => group.id === view.right)?.activeTabId ??
      null
  )
  const allTabs = useChatRooms((s) => s.allTabsFor === view.worktreeId)
  if (!allTabs || liveIds.length === 0) {
    return null
  }
  return (
    <AnchoredCover groupId={view.right} kind="all-tabs">
      <ChatRoomAllTabs view={view} tabIds={liveIds} activeTabId={activeRight} />
    </AnchoredCover>
  )
}
