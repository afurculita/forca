import React from 'react'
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
import { activeChatFilter } from './space-chat-filter'
import { NO_ACTIVITY, type SpaceActivity } from './space-activity'
import { SpaceChatsSection } from './SpaceChatsSection'
import { ProjectRow } from './SpaceTreeRows'
import { SpaceFoldersSection } from './SpaceFoldersSection'
import { SpaceChildWorkspaces, SpaceLineagePath } from './SpaceLineageSection'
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
 * all its Chats, its Child workspaces, and Folders (its own folder, plain folders and git repos
 * with their workspaces).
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
  // Today's chats only feed the status badge's "done" count; the Chats list shows them all.
  const today = todayRows(chats, now, finishedAfterMs)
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
      <SpaceLineagePath workspaces={workspaces} />
      {top}
      <SpaceTabsSection
        space={space}
        spaces={spaces}
        workspaces={notHome}
        chats={chats}
        label={label}
      />
      <SpaceChatsSection
        space={space.id}
        chats={chats}
        workspaces={workspaces}
        filter={filter}
        now={now}
        label={label}
      />
      <SpaceChildWorkspaces
        space={space.id}
        spaces={spaces}
        workspaces={workspaces}
        rows={rows}
        label={label}
      />
      <SpaceFoldersSection space={space} workspaces={workspaces} chats={chats} label={label} />
    </div>
  )
}
