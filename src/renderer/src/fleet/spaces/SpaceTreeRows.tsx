import React from 'react'
import { ChevronDown, Folder, FolderGit2, Pin } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { cn } from '@/lib/class-names'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import WorktreeContextMenu from '@/components/sidebar/workspace-actions/context-menu/WorktreeContextMenu'
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@/components/ui/context-menu'
import { AgentStateDot } from '@/components/agent/status/AgentStateDot'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import type { SpaceWorkspace } from './space-workspaces'
import { isWaitingForYou } from './spaces-model'
import { countWaiting, hasWorking, type SpaceInfo } from './space-data'
import { SpaceSquare } from './SpaceIcon'
import { PinMenuItem, WaitingBadge } from './SpaceDock'
import { OrcaStatusBadge } from '../mascot/OrcaStatusBadge'
import { useSpaceDraggable } from './SpaceDragContext'

/** Pinned workspaces first, then the most recently used. */
export function workspaceOrder(list: readonly SpaceWorkspace[]): SpaceWorkspace[] {
  return [...list].sort(
    (a, b) => Number(b.isPinned) - Number(a.isPinned) || b.lastActivityAt - a.lastActivityAt
  )
}

function chatState(chats: readonly DashboardAgentRow[]): 'waiting' | 'working' | null {
  return chats.some((row) => isWaitingForYou(row.state))
    ? 'waiting'
    : chats.some((row) => row.state === 'working')
      ? 'working'
      : null
}

const ROW =
  'flex h-7 w-full min-w-0 items-center gap-2 rounded-md text-left outline-none hover:bg-accent/60'

export function GroupRow({
  name,
  count,
  folded,
  cursor,
  onToggle
}: {
  name: string
  count: number
  folded: boolean
  cursor: boolean
  onToggle: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-expanded={!folded}
      onClick={onToggle}
      className={cn(
        'mt-2 flex h-6 w-full min-w-0 items-center gap-1 rounded-md px-1.5 text-[10.5px] font-semibold tracking-wider text-muted-foreground/75 uppercase outline-none hover:text-foreground',
        cursor && 'bg-accent/50 text-foreground'
      )}
    >
      <ChevronDown
        aria-hidden
        className={cn('size-3 shrink-0 transition-transform', folded && '-rotate-90')}
      />
      <span className="min-w-0 truncate">{name}</span>
      <span className="ms-auto font-normal tracking-normal tabular-nums opacity-70">{count}</span>
    </button>
  )
}

export function ProjectRow({
  space,
  chats,
  today,
  current,
  open,
  pinned,
  cursor,
  spaceIds,
  onClick
}: {
  space: SpaceInfo
  chats: readonly DashboardAgentRow[]
  today: readonly DashboardAgentRow[]
  current: boolean
  open: boolean
  pinned: boolean
  cursor: boolean
  spaceIds: readonly string[]
  onClick: () => void
}): React.JSX.Element {
  const waiting = countWaiting(chats)
  const draggable = useSpaceDraggable(space, 'tree')
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <button
          ref={draggable.ref}
          {...draggable.listeners}
          type="button"
          tabIndex={-1}
          data-forca-space-project-button
          aria-expanded={open}
          aria-current={current ? 'true' : undefined}
          onClick={onClick}
          className={cn(
            ROW,
            'h-[30px] ps-1.5 pe-2 text-[13px] text-foreground/90',
            current && 'bg-accent/70 font-semibold text-foreground',
            cursor && 'ring-1 ring-ring/70 ring-inset'
          )}
        >
          <SpaceSquare space={space} size="row" />
          <span className="min-w-0 flex-1 truncate">{space.name}</span>
          {/* The current row has its status badge; its pin shows in the dock. */}
          {pinned && !current ? (
            <Pin aria-hidden className="size-3 shrink-0 text-muted-foreground/60" />
          ) : null}
          {current ? (
            <OrcaStatusBadge
              working={chats.filter((row) => row.state === 'working').length}
              done={today.filter((row) => row.state === 'done').length}
            />
          ) : hasWorking(chats) ? (
            <AgentStateDot state="working" size="sm" />
          ) : null}
          <WaitingBadge count={waiting} inline />
        </button>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <PinMenuItem spaceIds={spaceIds} id={space.id} pinned={pinned} />
      </ContextMenuContent>
    </ContextMenu>
  )
}

export function WorkspaceRow({
  worktree,
  chats,
  active,
  cursor
}: {
  worktree: SpaceWorkspace
  chats: readonly DashboardAgentRow[]
  active: boolean
  cursor: boolean
}): React.JSX.Element {
  const record = useAppStore((state) => findWorktreeById(state, worktree.id))
  const mine = chats.filter((row) => row.tab.worktreeId === worktree.id)
  const state = chatState(mine)
  const row = (
    <button
      type="button"
      tabIndex={-1}
      data-forca-space-workspace={worktree.id}
      onClick={() => activateAndRevealWorkspace(worktree.id)}
      className={cn(
        ROW,
        'ps-[34px] pe-2 text-[12.5px] text-foreground/85',
        active && 'bg-accent text-foreground',
        cursor && 'ring-1 ring-ring/70 ring-inset'
      )}
    >
      {worktree.isPinned ? (
        <Pin aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      ) : worktree.folder ? (
        <Folder aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      ) : (
        <FolderGit2 aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      )}
      <span className="min-w-0 flex-1 truncate">{worktree.displayName}</span>
      {state ? <AgentStateDot state={state} size="sm" /> : null}
    </button>
  )
  return record ? <WorktreeContextMenu worktree={record}>{row}</WorktreeContextMenu> : row
}
