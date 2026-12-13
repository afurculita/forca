import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { tabGroupBodyAnchorName } from '@/components/tab-group/retained-pane/tab-group-body-anchor'
import { useChatRooms } from './chat-room-store'
import type { ChatRoomView } from './chat-room-model'
import { useChatOpenTabIds } from './tab-owner-store'
import { useChatRoomView } from './use-chat-room-view'
import { ChatRoomAllTabs } from './ChatRoomAllTabs'
import { ChatRoomNewButtons } from './ChatRoomNewButtons'

/**
 * Overlay seam: drawn over a room's right pane (by its CSS anchor, like upstream's browser
 * overlays) when the room shows nothing of its own, or while the all-tabs view is open.
 */
export function ChatRoomCoverLayer({
  worktreeId,
  isVisible
}: {
  worktreeId: string
  isVisible: boolean
}): React.JSX.Element | null {
  const view = useChatRoomView(worktreeId)
  return isVisible && view ? <ChatRoomCover view={view} /> : null
}

function ChatRoomCover({ view }: { view: ChatRoomView }): React.JSX.Element | null {
  const owned = useChatOpenTabIds(view.worktreeId, view.chat)
  const live = useAppStore((state) => {
    const tabs = state.unifiedTabsByWorktree[view.worktreeId] ?? []
    return owned.filter((id) => tabs.some((tab) => tab.id === id)).join('\0')
  })
  const liveIds = useMemo(() => (live ? live.split('\0') : []), [live])
  const activeRight = useAppStore(
    (state) =>
      state.groupsByWorktree[view.worktreeId]?.find((group) => group.id === view.right)
        ?.activeTabId ?? null
  )
  const allTabs = useChatRooms((s) => s.allTabsFor === view.worktreeId)
  const anchor = tabGroupBodyAnchorName(view.right)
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
  const showsOwnTab = activeRight !== null && liveIds.includes(activeRight)
  if (showsOwnTab && !allTabs) {
    return null
  }
  return (
    <div
      data-chat-room-cover={allTabs && liveIds.length > 0 ? 'all-tabs' : 'empty'}
      className="flex flex-col overflow-hidden bg-background"
      style={style}
    >
      {allTabs && liveIds.length > 0 ? (
        <ChatRoomAllTabs view={view} tabIds={liveIds} activeTabId={activeRight} />
      ) : (
        <ChatRoomEmpty worktreeId={view.worktreeId} />
      )}
    </div>
  )
}

/** The right side of a room that owns nothing open yet. */
function ChatRoomEmpty({ worktreeId }: { worktreeId: string }): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="text-sm font-medium text-foreground">
        {t('fleet.chatRooms.empty.title', 'Nothing open yet')}
      </div>
      <p className="max-w-72 text-xs text-muted-foreground">
        {t('fleet.chatRooms.empty.body', 'Pages, terminals and changes from this chat open here.')}
      </p>
      <ChatRoomNewButtons worktreeId={worktreeId} />
    </div>
  )
}
