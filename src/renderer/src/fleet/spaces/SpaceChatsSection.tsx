import React from 'react'
import { ArrowDownUp, Check, Plus } from 'lucide-react'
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

const EMPTY_NOTE: Record<ChatView, string> = {
  all: 'No chats yet.',
  'needs-you': 'No chats need you.',
  working: 'No chats working right now.',
  done: 'No finished chats.'
}

/**
 * Every chat of the project, from all its workspaces, however old. Chats that need you sit on top
 * with an amber mark. Chips narrow the list; the sort menu picks the order, and it is remembered.
 */
export function SpaceChatsSection({
  space,
  chats,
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
  const counts = countChats(chats)
  const names = new Map(workspaces.map((workspace) => [workspace.id, workspace.displayName]))
  const workspaceName = (chat: DashboardAgentRow): string => names.get(chat.tab.worktreeId) ?? ''
  const shown = listChats(chats, view, sort, {
    lastActivityAt: (chat) => Math.max(chat.entry.updatedAt, chat.startedAt),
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
          {counts.all > 0 ? (
            <span className="font-normal tabular-nums text-muted-foreground/60">{counts.all}</span>
          ) : null}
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
      {counts.all > 0 ? (
        <div
          role="toolbar"
          aria-label="Filter chats"
          data-forca-space-chat-views
          className="flex flex-wrap gap-1 px-2 pb-1"
        >
          {CHAT_VIEWS.map((option) => (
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
          <span className="min-w-0 truncate">{EMPTY_NOTE[view]}</span>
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
