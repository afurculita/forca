import React from 'react'
import type { SpaceId } from './spaces-model'
import { useSpaces } from './spaces-store'
import { todayRows, useSpaceWorkspaces, type SpaceInfo, type SpaceRows } from './space-data'
import { activeChatFilter } from './space-chat-filter'
import { NO_ACTIVITY, type SpaceActivity } from './space-activity'
import { SpaceChatsSection } from './SpaceChatsSection'
import { SpaceHead } from './SpaceHead'
import { SpaceFoldersSection } from './SpaceFoldersSection'
import { SpaceChildWorkspaces, SpaceLineagePath } from './SpaceLineageSection'
import { SidebarTabsSection } from '../browser/sidebar-tabs/SidebarTabsSection'

function Label({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="flex items-center gap-1 px-2.5 pt-3 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
      {children}
    </div>
  )
}

const label = (children: React.ReactNode): React.ReactNode => <Label>{children}</Label>

/**
 * Spaces mode: the space on screen, alone. Its header, then Tabs (the tabs of the workspace on screen),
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
  head,
  top
}: {
  space: SpaceInfo
  spaces: readonly SpaceInfo[]
  rows: SpaceRows
  activity: ReadonlyMap<SpaceId, SpaceActivity>
  now: number
  /** Pinned under the project's name and status line: the Start box. */
  head?: React.ReactNode
  /** Favorites and Needs you. */
  top: React.ReactNode
}): React.JSX.Element {
  const finishedAfterMs = useSpaces((state) => state.finishedAfterMs)
  const filter = activeChatFilter(
    useSpaces((state) => state.chatFilter),
    space.id
  )
  const workspaces = useSpaceWorkspaces(space.id)
  const chats = rows.get(space.id) ?? []
  // Today's chats only feed the status badge's "done" count; the Chats list shows them all.
  const today = todayRows(chats, now, finishedAfterMs)
  const spaceIds = spaces.map((entry) => entry.id)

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
      className="relative flex min-h-0 flex-1 flex-col"
    >
      {/* Forca fork: the name, status line and Start box stay put while the rest scrolls. */}
      <SpaceHead
        space={space}
        spaceIds={spaceIds}
        chats={chats}
        today={today}
        activity={activity.get(space.id) ?? NO_ACTIVITY}
      >
        {head}
      </SpaceHead>
      <div
        data-forca-space-scroll
        className="worktree-sidebar-scrollbar relative flex min-h-0 flex-1 flex-col overflow-y-auto pb-2"
      >
        <SpaceLineagePath workspaces={workspaces} />
        {top}
        <SidebarTabsSection space={space} chats={chats} label={label} />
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
    </div>
  )
}
