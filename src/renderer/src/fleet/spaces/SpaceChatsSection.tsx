import React, { useEffect, useMemo, useState } from 'react'
import { ArrowDownUp, Check, ChevronRight, Plus } from 'lucide-react'
import { cn } from '@/lib/class-names'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { isWaitingForYou, type SpaceId } from './spaces-model'
import { useSpaces } from './spaces-store'
import type { ChatFilterKind } from './space-chat-filter'
import {
  CHAT_SORT_LABEL,
  CHAT_SORTS,
  CHAT_VIEW_LABEL,
  CHAT_VIEWS,
  countChats,
  listChats,
  type ChatView
} from './space-chat-list'
import type { SpaceWorkspace } from './space-workspaces'
import { newChatInSpace } from './space-actions'
import { SpaceChatRow } from './SpaceRows'
import { splitArchived, staleArchiveKeys } from './chat-archive'
import { useChatArchive } from './chat-archive-store'
import { SIDEBAR_COUNT } from './sidebar-look'

const lastActivityAt = (chat: DashboardAgentRow): number =>
  Math.max(chat.entry.updatedAt, chat.startedAt)

const EMPTY_NOTE: Record<ChatView, string> = {
  all: 'No chats yet.',
  'needs-you': 'No chats need you.',
  working: 'No chats working right now.',
  done: 'No finished chats.'
}

/**
 * Every chat of the project, from all its workspaces, however old. Chats that need you sit on top
 * with an amber mark. Chips narrow the list; the sort menu picks the order, and it is remembered.
 * Archived chats leave the list (and its counts) until they do something again; a line at the
 * bottom shows them.
 */
export function SpaceChatsSection({
  space,
  chats: allChats,
  workspaces,
  filter,
  now,
  label
}: {
  space: SpaceId
  chats: readonly DashboardAgentRow[]
  workspaces: readonly SpaceWorkspace[]
  filter: ChatFilterKind | null
  now: number
  label: (children: React.ReactNode) => React.ReactNode
}): React.JSX.Element {
  const sort = useSpaces((state) => state.chatSort)
  const view: ChatView = filter ?? 'all'
  const marks = useChatArchive((state) => state.archived)
  const [showArchived, setShowArchived] = useState(false)
  const { shown: chats, archived } = useMemo(
    () => splitArchived(allChats, (chat) => marks[chat.paneKey], lastActivityAt),
    [allChats, marks]
  )
  // A chat that did something since it was archived is back for good: drop its mark.
  useEffect(() => {
    const stale = staleArchiveKeys(
      marks,
      new Map(allChats.map((chat) => [chat.paneKey, lastActivityAt(chat)]))
    )
    if (stale.length > 0) {
      useChatArchive.getState().unarchive(stale)
    }
  }, [allChats, marks])
  const counts = countChats(chats)
  // A chip that would show the same list as All, or nothing, is left out; no chips when none narrows.
  const chips = CHAT_VIEWS.filter(
    (option) =>
      option === 'all' || option === view || (counts[option] > 0 && counts[option] < counts.all)
  )
  const names = new Map(workspaces.map((workspace) => [workspace.id, workspace.displayName]))
  const workspaceName = (chat: DashboardAgentRow): string => names.get(chat.tab.worktreeId) ?? ''
  const shown = listChats(chats, view, sort, {
    lastActivityAt,
    workspaceName
  })
  const setView = (next: ChatView): void =>
    useSpaces
      .getState()
      .setChatFilter(next === 'all' || next === view ? null : { space, kind: next })

  return (
    <div data-forca-space-chats>
      {label(
        <>
          <span>Chats</span>
          {counts.all > 0 ? <span className={SIDEBAR_COUNT}>{counts.all}</span> : null}
          <span className="ms-auto flex items-center gap-0.5">
            <ChatSortMenu />
            <button
              type="button"
              aria-label="New chat in this space"
              title="New chat in this space"
              onClick={() => newChatInSpace(space)}
              className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <Plus className="size-3.5" />
            </button>
          </span>
        </>
      )}
      {counts.all > 0 && chips.length > 1 ? (
        <div
          role="toolbar"
          aria-label="Filter chats"
          data-forca-space-chat-views
          className="flex flex-wrap gap-1 px-3 pt-0.5 pb-1.5"
        >
          {chips.map((option) => (
            <ViewChip
              key={option}
              view={option}
              count={counts[option]}
              selected={view === option}
              onClick={() => setView(option)}
            />
          ))}
        </div>
      ) : null}
      {shown.length === 0 ? (
        <div className="flex items-center gap-1.5 px-2.5 py-1 text-[12px] text-muted-foreground">
          <span className="min-w-0 truncate">
            {view === 'all' && archived.length > 0 ? 'Every chat is archived.' : EMPTY_NOTE[view]}
          </span>
          {filter ? (
            <button
              type="button"
              onClick={() => useSpaces.getState().setChatFilter(null)}
              className="shrink-0 text-foreground underline-offset-2 hover:underline"
            >
              Clear
            </button>
          ) : null}
        </div>
      ) : (
        <div
          data-forca-space-chat-list
          data-forca-space-filtered={filter ?? undefined}
          className="px-1"
        >
          {shown.map((chat, index) => {
            const needsYou = isWaitingForYou(chat.state)
            const group = sort === 'workspace' && !needsYou ? workspaceName(chat) : null
            const previous = shown[index - 1]
            const newGroup =
              group !== null &&
              (!previous || isWaitingForYou(previous.state) || workspaceName(previous) !== group)
            return (
              <React.Fragment key={chat.paneKey}>
                {newGroup ? (
                  <div className="truncate px-1.5 pt-1.5 pb-0.5 text-[11px] text-muted-foreground/70">
                    {group || 'Other'}
                  </div>
                ) : null}
                <div
                  data-forca-space-chat-needs-you={needsYou ? '' : undefined}
                  className={cn(
                    needsYou &&
                      'rounded-md bg-amber-500/10 shadow-[inset_2px_0_0_0] shadow-amber-500'
                  )}
                >
                  <SpaceChatRow row={chat} now={now} />
                </div>
              </React.Fragment>
            )
          })}
        </div>
      )}
      {archived.length > 0 ? (
        <ArchivedChats
          chats={archived}
          now={now}
          open={showArchived}
          onToggle={() => setShowArchived(!showArchived)}
        />
      ) : null}
    </div>
  )
}

/** The archived chats, folded under one line at the bottom of the list. */
function ArchivedChats({
  chats,
  now,
  open,
  onToggle
}: {
  chats: readonly DashboardAgentRow[]
  now: number
  open: boolean
  onToggle: () => void
}): React.JSX.Element {
  return (
    <div data-forca-space-archived className="px-1 pt-1">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex h-6 w-full items-center gap-1 rounded-md px-1.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
      >
        <ChevronRight
          aria-hidden
          className={cn('size-3 shrink-0 transition-transform', open && 'rotate-90')}
        />
        <span>{chats.length === 1 ? '1 archived chat' : `${chats.length} archived chats`}</span>
      </button>
      {open ? (
        <div className="opacity-70">
          {chats.map((chat) => (
            <SpaceChatRow key={chat.paneKey} row={chat} now={now} />
          ))}
        </div>
      ) : null}
    </div>
  )
}

function ViewChip({
  view,
  count,
  selected,
  onClick
}: {
  view: ChatView
  count: number
  selected: boolean
  onClick: () => void
}): React.JSX.Element {
  const urgent = view === 'needs-you' && count > 0
  return (
    <button
      type="button"
      aria-pressed={selected}
      data-forca-space-chat-view={view}
      onClick={onClick}
      className={cn(
        'flex h-5 items-center gap-1 rounded-full border px-2 text-[11px] leading-none',
        selected
          ? 'border-foreground/30 bg-accent text-foreground'
          : 'border-border/60 text-muted-foreground hover:bg-accent/60 hover:text-foreground',
        urgent && !selected && 'border-amber-500/50 text-amber-600 dark:text-amber-400',
        count === 0 && !selected && 'opacity-50'
      )}
    >
      <span>{CHAT_VIEW_LABEL[view]}</span>
      <span className="tabular-nums">{count}</span>
    </button>
  )
}

function ChatSortMenu(): React.JSX.Element {
  const sort = useSpaces((state) => state.chatSort)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Sort chats: ${CHAT_SORT_LABEL[sort]}`}
          title={`Sort chats: ${CHAT_SORT_LABEL[sort]}`}
          data-forca-space-chat-sort={sort}
          className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <ArrowDownUp className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Sort chats (needs you stays on top)
        </DropdownMenuLabel>
        {CHAT_SORTS.map((option) => (
          <DropdownMenuItem
            key={option}
            data-forca-space-chat-sort-option={option}
            onSelect={() => useSpaces.getState().setChatSort(option)}
          >
            <Check className={cn('size-3.5', option === sort ? 'opacity-100' : 'opacity-0')} />
            {CHAT_SORT_LABEL[option]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
