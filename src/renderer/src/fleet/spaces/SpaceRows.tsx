import React from 'react'
import { CompactAgentRow } from '@/components/sidebar/workspace-card/activity/worktree-card-compact-agent-row'
import { activateWorktreeAgentPane } from '@/components/sidebar/workspace-card/activity/use-worktree-agent-activation'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { ChatRoomTree } from '../chat-rooms/ChatRoomTree'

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

/** A chat row: upstream's compact agent row, with the room's tree under it. */
export function SpaceChatRow({
  row,
  now
}: {
  row: DashboardAgentRow
  now: number
}): React.JSX.Element {
  return (
    <div className="min-w-0" data-forca-space-chat={row.paneKey}>
      <CompactAgentRow
        agent={row}
        now={now}
        showModel={false}
        onActivate={(tabId, paneKey) => openChat(row, tabId, paneKey)}
      />
      <ChatRoomTree worktreeId={row.tab.worktreeId} paneKey={row.paneKey} />
    </div>
  )
}
