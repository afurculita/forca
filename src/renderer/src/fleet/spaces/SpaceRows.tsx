import React from 'react'
import { CompactAgentRow } from '../session-recap/CompactAgentRowWithRecap'
import { activateWorktreeAgentPane } from '@/components/sidebar/workspace-card/activity/use-worktree-agent-activation'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { ChatRoomTree } from '../chat-rooms/ChatRoomTree'
import { useAppStore } from '@/store/index'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import WorktreeContextMenu from '@/components/sidebar/workspace-actions/context-menu/WorktreeContextMenu'

export function openChat(row: DashboardAgentRow, tabId: string, paneKey: string): void {
  activateWorktreeAgentPane(row.tab.worktreeId, tabId, paneKey)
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
  const worktree = useAppStore((state) => findWorktreeById(state, row.tab.worktreeId))
  const chat = (
    <CompactAgentRow
      agent={row}
      now={now}
      showModel={false}
      onActivate={(tabId, paneKey) => openChat(row, tabId, paneKey)}
    />
  )
  return (
    <div className="min-w-0" data-forca-space-chat={row.paneKey}>
      {worktree ? <WorktreeContextMenu worktree={worktree}>{chat}</WorktreeContextMenu> : chat}
      <ChatRoomTree worktreeId={row.tab.worktreeId} paneKey={row.paneKey} />
    </div>
  )
}
