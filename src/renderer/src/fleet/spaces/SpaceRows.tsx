import React from 'react'
import { useAppStore } from '@/store'
import { getStructuredAgentSessionTabsByPaneKey } from '@/components/native-chat/session/status/structured-agent-session-tabs'
import { CompactAgentRow } from '../session-recap/CompactAgentRowWithRecap'
import '../browser/sidebar-tabs/active-glass.css'
import { activateWorktreeAgentPane } from '@/components/sidebar/workspace-card/activity/use-worktree-agent-activation'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { ChatRoomTree } from '../chat-rooms/ChatRoomTree'
import { bringChatOutOfRoomSide } from '../chat-rooms/chat-out-of-room-side'
import { ChatRoomRootRow } from '../chat-rooms/ChatRoomRootRow'
import { ChatRowMoveInDrop } from '../chat-rooms/RoomMoveDrops'
import { cueSplitPartForRow } from '../chat-rooms/split-part-cue'
import { useIsChatOnScreen } from '../chat-rooms/use-chat-on-screen'
import { useFoundWorktree } from './space-data'
import WorktreeContextMenu from '@/components/sidebar/workspace-actions/context-menu/WorktreeContextMenu'

export function openChat(row: DashboardAgentRow, tabId: string, paneKey: string): void {
  const activate = (): void => activateWorktreeAgentPane(row.tab.worktreeId, tabId, paneKey)
  // A chat hidden on a room's right side could never come on screen there: it moves out first.
  // The row names a native chat by its pane key; its tab id is the strip tab's own.
  const chatTab =
    getStructuredAgentSessionTabsByPaneKey(useAppStore.getState().unifiedTabsByWorktree).get(
      paneKey
    )?.id ?? tabId
  if (!bringChatOutOfRoomSide(row.tab.worktreeId, chatTab, activate)) {
    activate()
  }
  // A room that is a part of the split on screen: the split stays and its card gets the cue.
  cueSplitPartForRow(row.tab.worktreeId, chatTab)
}

export function SectionLabel({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="px-2 pt-3 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
      {children}
    </div>
  )
}

/** A chat row: upstream's compact agent row, with the room's tree under it. Right-click opens the
 *  same menu as in the normal sidebar: the row reports itself to its workspace's menu. */
export function SpaceChatRow({
  row,
  now
}: {
  row: DashboardAgentRow
  now: number
}): React.JSX.Element {
  const worktree = useFoundWorktree(row.tab.worktreeId)
  // The chat you are in shows as active, the way the workspace card's agent list does.
  const onScreen = useIsChatOnScreen(row.tab.worktreeId, row.activationPaneKey ?? row.paneKey)
  // The chat you are in gets its glass look from active-glass.css.
  // A sidebar row dropped on the chat's row joins its room (FOR-450).
  const chat = (
    <ChatRowMoveInDrop worktreeId={row.tab.worktreeId} paneKey={row.paneKey}>
      <div data-forca-chat-glass>
        <CompactAgentRow
          agent={row}
          now={now}
          isFocusedPane={onScreen}
          showModel={false}
          onActivate={(tabId, paneKey) => openChat(row, tabId, paneKey)}
        />
      </div>
    </ChatRowMoveInDrop>
  )
  return (
    <div className="min-w-0" data-forca-space-chat={row.paneKey}>
      <ChatRoomRootRow worktreeId={row.tab.worktreeId} paneKey={row.paneKey} />
      {worktree ? <WorktreeContextMenu worktree={worktree}>{chat}</WorktreeContextMenu> : chat}
      <ChatRoomTree worktreeId={row.tab.worktreeId} paneKey={row.paneKey} />
    </div>
  )
}
