import {
  ListTree,
  Maximize2,
  MessageSquare,
  Minimize2,
  MoreHorizontal,
  PanelRightOpen
} from 'lucide-react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useOptionalShortcutLabel } from '@/lib/keyboard/useShortcutLabel'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { NativeChatSettingsButton } from '@/components/native-chat/appearance/NativeChatSettingsButton'
import { useWorktreeAgentRow } from '@/components/sidebar/workspace-card/activity/useWorktreeAgentRows'
import { useAgentRowConversationName } from '@/components/dashboard/rows/use-agent-row-conversation-name'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { getAgentRowPrimaryText } from '../../../../shared/agent-status/presentation/agent-row-primary-text'
import { liveTabTitle } from './chat-chips-model'
import { setChatRoomMode } from './chat-room-actions'
import { filledRoomLayout } from './chat-room-fill'
import { OWN_SCREEN, toggleRoomBeside } from './screen-model'
import { useScreens } from './screen-store'
import type { ChatRoomView } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { tabAgentPaneKey } from './chat-room-status'
import { useChatRoomView, useRoomRightPanes } from './use-chat-room-view'
import { PaneHead } from '../no-tab-strip/PaneHead'
import { useSidebarOnlyTabs } from '../no-tab-strip/use-sidebar-only-tabs'
import { ChatRoomBackChip } from './quick-chat/ChatRoomBackChip'
import { RoomBottomPaneMenuItem } from './RoomBottomPaneMenuItem'
import './room-chat-header.css'

export const ROOM_FOCUS_RING = 'outline-none focus-visible:ring-2 focus-visible:ring-ring'

/** The room on screen in the workspace, when this tab is its chat. */
function useHeaderRoom(worktreeId: string, tabId: string): ChatRoomView | null {
  const view = useChatRoomView(worktreeId)
  return view?.chatTabId === tabId ? view : null
}

type HeaderProps = { worktreeId: string; tabId: string }

/** A label with its shortcut, when one is bound, for a tooltip. */
function TipText({ label, shortcut }: { label: string; shortcut: string | null }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {label}
      {shortcut ? <span className="opacity-70">{shortcut}</span> : null}
    </span>
  )
}

/**
 * Chat header seam: in a room, the tree button leads the chat's own header (a native chat's, or the
 * pane title of a chat drawn over a terminal). `withName` adds the chat's name, for a header that
 * has none of its own. Null outside a room.
 */
export function ChatRoomTreeButton({
  worktreeId,
  tabId,
  withName = false
}: HeaderProps & { withName?: boolean }): React.JSX.Element | null {
  const view = useHeaderRoom(worktreeId, tabId)
  return view ? <TreeButton view={view} withName={withName} /> : null
}

function TreeButton({ view, withName }: { view: ChatRoomView; withName: boolean }) {
  const t = useTranslate()
  const treeOpen = useChatRooms((s) => s.rooms[view.chat]?.treeOpen !== false)
  const shortcut = useOptionalShortcutLabel('chatRoom.toggleTree')
  const label = treeOpen
    ? t('fleet.chatRooms.room.hideTree', 'Hide the tab tree')
    : t('fleet.chatRooms.room.showTree', 'Show the tab tree')
  return (
    // The chat header lets clicks pass through except on its actions; this button must take them.
    <span className="pointer-events-auto flex min-w-0 shrink-0 items-center gap-1.5">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="pane-title"
            size="icon-xs"
            data-chat-room-tree-button={view.chat}
            aria-label={label}
            aria-pressed={treeOpen}
            onClick={(event) => {
              event.stopPropagation()
              useChatRooms.getState().setTreeOpen(view.chat, !treeOpen)
            }}
            className={cn(treeOpen && 'bg-accent text-foreground')}
          >
            <ListTree aria-hidden className="size-3" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={4}>
          <TipText label={label} shortcut={shortcut} />
        </TooltipContent>
      </Tooltip>
      <FillButton view={view} />
      <ShowViewButton view={view} />
      {withName ? <ChatRoomName view={view} /> : null}
      <ChatRoomBackChip view={view} />
    </span>
  )
}

/** With the room's view hidden (only the chat shows), brings the view back on the right. */
function ShowViewButton({ view }: { view: ChatRoomView }) {
  const t = useTranslate()
  const hidden = useChatRooms((s) => s.sideOnly[view.worktreeId] === 'chat')
  if (!hidden) {
    return null
  }
  const label = t('fleet.chatRooms.head.showView', 'Show the view')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="pane-title"
          size="icon-xs"
          data-room-view-show=""
          aria-label={label}
          onClick={(event) => {
            event.stopPropagation()
            useChatRooms.getState().setSideOnly(view.worktreeId, null)
          }}
        >
          <PanelRightOpen aria-hidden className="size-3" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

/**
 * Fills the window with the room, or shows the person's other panes beside it again. Only when
 * the workspace has panes besides the room's two.
 */
function FillButton({ view }: { view: ChatRoomView }) {
  const t = useTranslate()
  // The room alone on screen; else it sits beside the person's panes (screen-model.ts).
  const screen = useScreens((s) => s.screens[view.worktreeId])
  const filled = screen?.kind !== 'split'
  const hasOthers = useAppStoreKey(
    'layoutByWorktree',
    (layouts) => filledRoomLayout(layouts[view.worktreeId], view) !== null
  )
  if (!hasOthers) {
    return null
  }
  const label = filled
    ? t('fleet.chatRooms.room.showOthers', 'Show your other panes')
    : t('fleet.chatRooms.room.fill', 'Fill the window with this room')
  const Icon = filled ? Minimize2 : Maximize2
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="pane-title"
          size="icon-xs"
          data-chat-room-fill={filled ? 'on' : 'off'}
          aria-label={label}
          aria-pressed={filled}
          onClick={(event) => {
            event.stopPropagation()
            useScreens
              .getState()
              .setScreen(view.worktreeId, toggleRoomBeside(screen ?? OWN_SCREEN, view.chat))
          }}
        >
          <Icon aria-hidden className="size-3" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

/** Chat header seam: the room's ⋯ menu ("Make it a chat", the bottom pane). Null outside a room. */
export function ChatRoomHeaderMenu({ worktreeId, tabId }: HeaderProps): React.JSX.Element | null {
  const t = useTranslate()
  const view = useHeaderRoom(worktreeId, tabId)
  if (!view) {
    return null
  }
  const label = t('fleet.chatRooms.room.menu', 'Room actions')
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="pane-title"
              size="icon-xs"
              data-chat-room-menu={view.chat}
              aria-label={label}
              onClick={(event) => event.stopPropagation()}
            >
              <MoreHorizontal aria-hidden className="size-3" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={4}>
          {label}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
        <DropdownMenuItem onSelect={() => setChatRoomMode(view.chat, false)}>
          <MessageSquare />
          {t('fleet.chatRooms.makeChat', 'Make it a chat')}
        </DropdownMenuItem>
        <RoomBottomPaneMenuItem view={view} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The chat's name as its sidebar row shows it; the tab label only without a row. */
function ChatRoomName({ view }: { view: ChatRoomView }): React.JSX.Element {
  const chatTab = useAppStoreKey(
    'unifiedTabsByWorktree',
    (tabs) => tabs[view.worktreeId]?.find((tab) => tab.id === view.chatTabId) ?? null
  )
  const paneKey = useAppStoreKey('agentStatusByPaneKey', (statuses) =>
    chatTab ? tabAgentPaneKey(statuses, chatTab) : null
  )
  const fallback = chatTab ? liveTabTitle(chatTab, undefined) : ''
  const row = useWorktreeAgentRow(paneKey ?? '')
  return (
    <span className="min-w-0 truncate text-xs font-medium text-foreground">
      {row ? <ChatRowName row={row} fallback={fallback} /> : fallback}
    </span>
  )
}

function ChatRowName({ row, fallback }: { row: DashboardAgentRow; fallback: string }) {
  const name = useAgentRowConversationName(row)
  return <>{name || getAgentRowPrimaryText(row.entry) || fallback}</>
}

type HeaderEndProps = HeaderProps & { isActivePane: boolean; canShowTerminal?: boolean }

/**
 * Terminal pane header seam (TerminalPaneHeaderOverlay): the end of the active pane's actions, the
 * room's ⋯ menu and then upstream's chat settings button, which shows only for a chat pane.
 */
export function ChatRoomHeaderEnd({ isActivePane, canShowTerminal, ...ids }: HeaderEndProps) {
  if (!isActivePane) {
    return null
  }
  return (
    <>
      <ChatRoomHeaderMenu {...ids} />
      {canShowTerminal ? <NativeChatSettingsButton /> : null}
    </>
  )
}

type StripProps = {
  worktreeId: string
  groupId: string
  isTopEdge: boolean
  reserveCollapsedSidebarHeaderSpace: boolean
  reserveClosedExplorerToggleSpace: boolean
  reservedRightWidth?: number
  isFocused?: boolean
  isShellTopStrip?: boolean
}

/**
 * Strip seam for TabGroupPanel. A room's left pane has no tab strip: its chat never changes, so its
 * own header carries the room's controls; only where the collapsed sidebar's window controls sit
 * over the pane does an empty row stay, so they cover nothing. Each pane of its right side shows
 * upstream's strip (null here), with only the room's own and shared tabs in it
 * (useChatRoomStripTabs; fleet/plans/simple-screens.md, "Inside a room"). Other panes show
 * `PaneHead` when tabs are switched from the sidebar only, else upstream's strip (null).
 */
export function useChatRoomStripCover(props: StripProps): React.ReactNode {
  const view = useChatRoomView(props.worktreeId)
  const sidebarOpen = useAppStoreKey('sidebarOpen')
  const rightPanes = useRoomRightPanes(props.worktreeId, view)
  const sidebarOnly = useSidebarOnlyTabs(props.worktreeId)
  if (view && rightPanes.includes(props.groupId)) {
    // A room's things are tabs: its right side keeps a tab row even with sidebar-only tabs.
    return null
  }
  // Not a room pane: with tabs switched from the sidebar only, a quiet head (no-tab-strip.md),
  // also beside a room on screen.
  if (sidebarOnly && view?.left !== props.groupId) {
    return (
      <PaneHead
        worktreeId={props.worktreeId}
        groupId={props.groupId}
        isFocused={props.isFocused === true}
        space={props}
      />
    )
  }
  if (view?.left !== props.groupId) {
    return null
  }
  const underWindowControls =
    props.isTopEdge && props.reserveCollapsedSidebarHeaderSpace && !sidebarOpen
  return underWindowControls ? (
    <div
      data-chat-room-left-pane=""
      className="h-(--app-header-height) shrink-0"
      // Upstream marks window-drag areas this way.
      data-terminal-focus-release-surface="true"
    />
  ) : (
    <div data-chat-room-left-pane="" hidden />
  )
}
