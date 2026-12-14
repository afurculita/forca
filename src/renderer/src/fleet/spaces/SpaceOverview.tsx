import React from 'react'
import { Plus } from 'lucide-react'
import { lastEnteredDoneAt } from '@/components/dashboard/rows/agent-finished-timestamp'
import type { SpaceId } from './spaces-model'
import { useSpaces } from './spaces-store'
import {
  todayRows,
  usePinnedSpaces,
  useSpaceWorkspaces,
  type SpaceInfo,
  type SpaceRows
} from './space-data'
import { useSpaceRecords } from './space-records-store'
import { activeChatFilter, filterChats } from './space-chat-filter'
import { NO_ACTIVITY, type SpaceActivity } from './space-activity'
import { newChatInSpace } from './space-actions'
import { SpaceChatRow } from './SpaceRows'
import { ProjectRow } from './SpaceTreeRows'
import { SpaceFoldersSection } from './SpaceFoldersSection'
import { SpaceTabsSection } from '../browser/space-tabs/SpaceTabsSection'

function Label({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="flex items-center gap-1 px-2.5 pt-3 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
      {children}
    </div>
  )
}

const label = (children: React.ReactNode): React.ReactNode => <Label>{children}</Label>

/**
 * Spaces mode: the space on screen, alone. Its header, then Tabs (pages you opened yourself),
 * today's Chats, and Folders (its own folder, plain folders and git repos with their workspaces).
 * The dock and the All sheet move between spaces.
 */
export function SpaceOverview({
  space,
  spaces,
  rows,
  activity,
  now,
  top
}: {
  space: SpaceInfo
  spaces: readonly SpaceInfo[]
  rows: SpaceRows
  activity: ReadonlyMap<SpaceId, SpaceActivity>
  now: number
  /** Favorites and Needs you. */
  top: React.ReactNode
}): React.JSX.Element {
  const finishedAfterMs = useSpaces((state) => state.finishedAfterMs)
  const filter = activeChatFilter(
    useSpaces((state) => state.chatFilter),
    space.id
  )
  const pinnedIds = usePinnedSpaces()
  const workspaces = useSpaceWorkspaces(space.id)
  const homeRepoId = useSpaceRecords((state) => state.records[space.id]?.homeRepoId ?? null)
  const chats = rows.get(space.id) ?? []
  const today = todayRows(chats, now, finishedAfterMs)
  const shownChats = filter
    ? filterChats(chats, filter, lastEnteredDoneAt, now, finishedAfterMs)
    : today
  const spaceIds = spaces.map((entry) => entry.id)
  const notHome = workspaces.filter((workspace) => workspace.repoId !== homeRepoId)

  return (
    <div
      data-forca-space-overview={space.id}
      // Esc clears the status badge's chat filter, as it did in the old tree.
      onKeyDown={(event) => {
        if (event.key === 'Escape' && filter) {
          event.preventDefault()
          useSpaces.getState().setChatFilter(null)
        }
      }}
      className="worktree-sidebar-scrollbar relative flex min-h-0 flex-1 flex-col overflow-y-auto pb-2"
    >
      <div className="px-1.5 pt-1.5">
        <ProjectRow
          space={space}
          chats={chats}
          activity={activity.get(space.id) ?? NO_ACTIVITY}
          today={today}
          current
          open
          pinned={pinnedIds.includes(space.id)}
          cursor={false}
          spaceIds={spaceIds}
          onClick={() => {}}
        />
      </div>
      {top}
      <SpaceTabsSection space={space} spaces={spaces} workspaces={notHome} label={label} />
      <div data-forca-space-chats>
        <Label>
          <span>Chats</span>
          <button
            type="button"
            aria-label="New chat in this space"
            title="New chat in this space"
            onClick={() => newChatInSpace(space.id)}
            className="ms-auto grid size-5 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Plus className="size-3.5" />
          </button>
        </Label>
        {shownChats.length === 0 ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1 text-[12px] text-muted-foreground">
            <span className="min-w-0 truncate">
              {filter === 'working'
                ? 'No chats working right now.'
                : filter
                  ? 'No finished chats today.'
                  : 'No chats today.'}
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
            data-forca-space-today
            data-forca-space-filtered={filter ?? undefined}
            className="px-1"
          >
            {shownChats.map((chat) => (
              <SpaceChatRow key={chat.paneKey} row={chat} now={now} />
            ))}
          </div>
        )}
      </div>
      <SpaceFoldersSection space={space} workspaces={workspaces} chats={chats} label={label} />
    </div>
  )
}
