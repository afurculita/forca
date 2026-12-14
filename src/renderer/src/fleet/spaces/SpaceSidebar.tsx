import React, { useEffect, useState } from 'react'
import { Folder, Pin, FolderGit2 } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { CompactAgentRow } from '../session-recap/CompactAgentRowWithRecap'
import type { DashboardAgentRow } from '@/components/dashboard/rows/dashboard-agent-row'
import { AgentStateDot } from '@/components/agent/status/AgentStateDot'
import { FLEET_SPACE_SWIPE_ATTR } from '../../../../shared/fleet/spaces/space-swipe'
import type { SpaceWorkspace } from './space-workspaces'
import { isWaitingForYou } from './spaces-model'
import { useSpaces } from './spaces-store'
import {
  todayRows,
  useShownSpace,
  useSpaceList,
  useSpaceRows,
  useSpaceWorkspaces,
  type SpaceInfo,
  type SpaceRows
} from './space-data'
import { switchToSpace } from './space-actions'
import { SpaceDock, SpaceSquare } from './SpaceDock'
import { SpaceFavorites } from './SpaceFavorites'
import { openChat, SectionLabel, SpaceChatRow } from './SpaceRows'
import { OrcaNote } from '../mascot/OrcaMascot'
import { OrcaStatusBadge } from '../mascot/OrcaStatusBadge'

/** A minute clock for the rows' ages and for when finished chats leave Today. */
function useMinuteClock(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(
    () => installWindowVisibilityInterval({ run: () => setNow(Date.now()), intervalMs: 60_000 }),
    []
  )
  return now
}

function WorkspaceRow({
  worktree,
  rows,
  active
}: {
  worktree: SpaceWorkspace
  rows: readonly DashboardAgentRow[]
  active: boolean
}): React.JSX.Element {
  const mine = rows.filter((row) => row.tab.worktreeId === worktree.id)
  const state = mine.some((row) => isWaitingForYou(row.state))
    ? 'waiting'
    : mine.some((row) => row.state === 'working')
      ? 'working'
      : null
  return (
    <button
      type="button"
      data-forca-space-workspace={worktree.id}
      onClick={() => activateAndRevealWorkspace(worktree.id)}
      className={cn(
        'flex h-7 w-full min-w-0 items-center gap-2 rounded-md px-2 text-left text-[13px] text-foreground/90 hover:bg-accent/60',
        active && 'bg-accent text-foreground'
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
}

// Needs you lists this many chats, then "+N more".
const NEEDS_YOU_LIMIT = 4

/** Chats in other spaces that wait for you; a click goes to that space and chat. */
function NeedsYou({
  rows,
  shown,
  spaces,
  now
}: {
  rows: SpaceRows
  shown: string | null
  spaces: readonly SpaceInfo[]
  now: number
}): React.JSX.Element | null {
  const t = useTranslate()
  const waiting = spaces.flatMap((space) =>
    space.id === shown
      ? []
      : (rows.get(space.id) ?? [])
          .filter((row) => isWaitingForYou(row.state))
          .map((row) => ({ row, space }))
  )
  if (waiting.length === 0) {
    return null
  }
  return (
    <div data-forca-space-needs-you className="px-1.5">
      <SectionLabel>{t('fleet.spaces.needsYou', 'Needs you')}</SectionLabel>
      {waiting.slice(0, NEEDS_YOU_LIMIT).map(({ row, space }) => (
        <div key={row.paneKey} className="flex min-w-0 items-center gap-1 ps-1">
          <SpaceSquare space={space} size="xs" />
          <div className="min-w-0 flex-1">
            <CompactAgentRow
              agent={row}
              now={now}
              showModel={false}
              onActivate={(tabId, paneKey) => {
                switchToSpace(space.id)
                openChat(row, tabId, paneKey)
              }}
            />
          </div>
        </div>
      ))}
      {waiting.length > NEEDS_YOU_LIMIT ? (
        <div className="px-2 py-0.5 text-xs text-muted-foreground">
          {t('fleet.spaces.needsYouMore', '+{{count}} more', {
            count: waiting.length - NEEDS_YOU_LIMIT
          })}
        </div>
      ) : null}
    </div>
  )
}

/** Spaces mode: one project's workspaces and chats, with the dock at the bottom. */
export function SpaceSidebar(): React.JSX.Element {
  const t = useTranslate()
  const spaces = useSpaceList()
  const shownId = useShownSpace()
  const rows = useSpaceRows()
  const now = useMinuteClock()
  const finishedAfterMs = useSpaces((state) => state.finishedAfterMs)
  const needsYouOn = useSpaces((state) => state.needsYou)
  const swipeOn = useSpaces((state) => state.swipeOn)
  const swipe = useSpaces((state) => state.swipe)
  const activeWorktreeId = useAppStore((state) => state.activeWorktreeId)
  const shown = spaces.find((space) => space.id === shownId) ?? null
  const worktrees = useSpaceWorkspaces(shownId)
  const spaceChats = (shownId ? rows.get(shownId) : undefined) ?? []
  const today = todayRows(spaceChats, now, finishedAfterMs)
  const pinned = worktrees.filter((worktree) => worktree.isPinned)
  const others = [...worktrees]
    .filter((worktree) => !worktree.isPinned)
    .sort((a, b) => b.lastActivityAt - a.lastActivityAt)
  const slide = swipe ? swipe.direction * -Math.min(swipe.progress, 1) * 28 : 0

  return (
    <div
      {...(swipeOn ? { [FLEET_SPACE_SWIPE_ATTR]: '' } : {})}
      data-forca-space-sidebar={shownId ?? ''}
      className="relative flex min-h-0 flex-1 flex-col"
    >
      {shown ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-28"
          style={{
            background: `linear-gradient(to bottom, color-mix(in srgb, ${shown.color} 22%, transparent), transparent)`
          }}
        />
      ) : null}
      <div
        className="relative min-h-0 flex-1 overflow-y-auto px-1.5 pb-2 scrollbar-sleek"
        style={
          slide
            ? { transform: `translateX(${slide}px)`, opacity: 1 - Math.abs(slide) / 80 }
            : undefined
        }
      >
        <SpaceFavorites />
        {needsYouOn ? <NeedsYou rows={rows} shown={shownId} spaces={spaces} now={now} /> : null}
        {shown ? (
          <div className="flex min-w-0 items-center gap-2 px-2 pt-2.5 pb-0.5">
            <SpaceSquare space={shown} size="sm" />
            <span className="min-w-0 truncate text-[13.5px] font-semibold text-foreground">
              {shown.name}
            </span>
            <OrcaStatusBadge
              working={spaceChats.filter((row) => row.state === 'working').length}
              done={today.filter((row) => row.state === 'done').length}
            />
          </div>
        ) : null}
        {pinned.length > 0 ? (
          <>
            <SectionLabel>{t('fleet.spaces.pinned', 'Pinned')}</SectionLabel>
            {pinned.map((worktree) => (
              <WorkspaceRow
                key={worktree.id}
                worktree={worktree}
                rows={spaceChats}
                active={worktree.id === activeWorktreeId}
              />
            ))}
          </>
        ) : null}
        <SectionLabel>{t('fleet.spaces.today', 'Today')}</SectionLabel>
        {today.length > 0 ? (
          today.map((row) => <SpaceChatRow key={row.paneKey} row={row} now={now} />)
        ) : (
          <OrcaNote pose="hello">{t('fleet.spaces.noChats', 'No chats today')}</OrcaNote>
        )}
        {worktrees.length > 1 && others.length > 0 ? (
          <>
            <SectionLabel>{t('fleet.spaces.workspaces', 'Workspaces')}</SectionLabel>
            {others.map((worktree) => (
              <WorkspaceRow
                key={worktree.id}
                worktree={worktree}
                rows={spaceChats}
                active={worktree.id === activeWorktreeId}
              />
            ))}
          </>
        ) : null}
      </div>
      <SpaceDock spaces={spaces} rows={rows} shown={shownId} now={now} />
    </div>
  )
}
