import { ListTree, MessageSquare, MoreHorizontal } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { AgentStateDot } from '@/components/agent/status/AgentStateDot'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { liveTabTitle } from './chat-chips-model'
import { setChatRoomMode } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import { tabAgentPaneKey, useTabAgentState } from './chat-room-status'
import { useWorktreeAgentRow } from '@/components/sidebar/workspace-card/activity/useWorktreeAgentRows'
import { useAgentRowConversationName } from '@/components/dashboard/rows/use-agent-row-conversation-name'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { getAgentRowPrimaryText } from '../../../../shared/agent-status/presentation/agent-row-primary-text'
import type { ChatRoomView } from './chat-room-model'
import { useChatRoomView } from './use-chat-room-view'

export const ROOM_FOCUS_RING = 'outline-none focus-visible:ring-2 focus-visible:ring-ring'
const ICON_BUTTON = cn(
  'titlebar-no-drag grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground',
  ROOM_FOCUS_RING
)

type BarProps = {
  worktreeId: string
  groupId: string
  isTopEdge: boolean
  reserveCollapsedSidebarHeaderSpace: boolean
}

/**
 * Strip seam for TabGroupPanel: a room's left pane shows this slim title bar in place of its tab
 * strip, because the chat never changes there. Null for every other pane.
 */
export function useChatRoomTitleBar(props: BarProps): React.ReactNode {
  const view = useChatRoomView(props.worktreeId)
  return view?.left === props.groupId ? <ChatRoomTitleBar view={view} {...props} /> : null
}

function ChatRoomTitleBar({
  view,
  worktreeId,
  isTopEdge,
  reserveCollapsedSidebarHeaderSpace
}: BarProps & { view: ChatRoomView }): React.JSX.Element {
  const t = useTranslate()
  const chatTab = useAppStore(
    (state) =>
      state.unifiedTabsByWorktree[worktreeId]?.find((tab) => tab.id === view.chatTabId) ?? null
  )
  const sidebarOpen = useAppStore((state) => state.sidebarOpen)
  const treeOpen = useChatRooms((s) => s.rooms[view.chat]?.treeOpen !== false)
  const agentState = useTabAgentState(chatTab)
  const tabTitle = chatTab ? liveTabTitle(chatTab, undefined) : ''
  const paneKey = useAppStore((state) =>
    chatTab ? tabAgentPaneKey(state.agentStatusByPaneKey, chatTab) : null
  )
  const treeLabel = treeOpen
    ? t('fleet.chatRooms.room.hideTree', 'Hide the tab tree')
    : t('fleet.chatRooms.room.showTree', 'Show the tab tree')
  return (
    <div
      data-chat-room-title-bar={view.chat}
      className={cn(
        'flex shrink-0 items-center gap-1.5 border-b border-sidebar-border px-2 text-xs',
        isTopEdge ? 'h-(--app-header-height)' : 'h-(--split-tab-strip-height)'
      )}
      // Upstream marks window-drag areas this way; buttons opt out with titlebar-no-drag.
      data-terminal-focus-release-surface="true"
    >
      {reserveCollapsedSidebarHeaderSpace && !sidebarOpen ? (
        <div className="shrink-0" style={{ width: 'var(--collapsed-sidebar-header-width)' }} />
      ) : null}
      <button
        type="button"
        aria-label={treeLabel}
        title={treeLabel}
        aria-pressed={treeOpen}
        onClick={() => useChatRooms.getState().setTreeOpen(view.chat, !treeOpen)}
        className={cn(ICON_BUTTON, treeOpen && 'bg-accent text-foreground')}
      >
        <ListTree aria-hidden className="size-3.5" />
      </button>
      <MessageSquare aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      <span className="min-w-0 truncate font-medium text-foreground">
        <ChatRoomName paneKey={paneKey} fallback={tabTitle} />
      </span>
      <AgentStateDot state={agentState ?? 'idle'} size="sm" />
      <span className="flex-1" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={t('fleet.chatRooms.room.menu', 'Room actions')}
            className={ICON_BUTTON}
          >
            <MoreHorizontal aria-hidden className="size-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setChatRoomMode(view.chat, false)}>
            <MessageSquare />
            {t('fleet.chatRooms.room.turnBack', 'Turn back into a chat')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

/** The chat's name as its sidebar row shows it; the tab label ("Terminal 1") only without a row. */
function ChatRoomName({
  paneKey,
  fallback
}: {
  paneKey: string | null
  fallback: string
}): React.JSX.Element {
  const row = useWorktreeAgentRow(paneKey ?? '')
  return row ? <ChatRowName row={row} fallback={fallback} /> : <>{fallback}</>
}

function ChatRowName({
  row,
  fallback
}: {
  row: DashboardAgentRow
  fallback: string
}): React.JSX.Element {
  const name = useAgentRowConversationName(row)
  return <>{name || getAgentRowPrimaryText(row.entry) || fallback}</>
}
