import React from 'react'
import type { SpaceId } from './spaces-model'
import { useSpaces } from './spaces-store'
import { todayRows, useSpaceWorkspaces, type SpaceInfo, type SpaceRows } from './space-data'
import { activeChatFilter } from './space-chat-filter'
import { NO_ACTIVITY, type SpaceActivity } from './space-activity'
import { SpaceChatsSection } from './SpaceChatsSection'
import { SpaceThreadsSection } from './SpaceThreadsSection'
import { SpaceHead } from './SpaceHead'
import { SpaceFoldersSection } from './SpaceFoldersSection'
import { SpaceChildWorkspaces, SpaceLineagePath } from './SpaceLineageSection'
import { SidebarTabsSection } from '../browser/sidebar-tabs/SidebarTabsSection'
import { SIDEBAR_SECTION_LABEL } from './sidebar-look'
import type { SpaceSectionId } from './space-sections'

function Label({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <div className={SIDEBAR_SECTION_LABEL}>{children}</div>
}

const label = (children: React.ReactNode): React.ReactNode => <Label>{children}</Label>

/**
 * Spaces mode: the space on screen, alone. Its header, then its sections in the person's order:
 * Favorites, Links, Needs you, Work, Tabs (the workspace on screen's tabs), all its Chats, its
 * Threads, its Child workspaces, and Folders (its own folder, plain folders and git repos with
 * their workspaces).
 * The dock and the All sheet move between spaces.
 */
export function SpaceOverview({
  space,
  spaces,
  rows,
  activity,
  now,
  head,
  extra
}: {
  space: SpaceInfo
  spaces: readonly SpaceInfo[]
  rows: SpaceRows
  activity: ReadonlyMap<SpaceId, SpaceActivity>
  now: number
  /** Pinned under the project's name and status line: the Start box. */
  head?: React.ReactNode
  /** The sections SpaceSidebar draws itself: Favorites, Links, Needs you and Work. */
  extra: Partial<Record<SpaceSectionId, React.ReactNode>>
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
  const sections = useSpaces((state) => state.sections)
  const drawn: Record<SpaceSectionId, React.ReactNode> = {
    favorites: extra.favorites,
    links: extra.links,
    needsYou: extra.needsYou,
    work: extra.work,
    tabs: <SidebarTabsSection space={space} chats={chats} label={label} />,
    chats: (
      <SpaceChatsSection
        space={space.id}
        chats={chats}
        workspaces={workspaces}
        filter={filter}
        now={now}
        label={label}
      />
    ),
    threads: <SpaceThreadsSection space={space.id} workspaces={workspaces} label={label} />,
    children: (
      <SpaceChildWorkspaces
        space={space.id}
        spaces={spaces}
        workspaces={workspaces}
        rows={rows}
        label={label}
      />
    ),
    folders: (
      <SpaceFoldersSection space={space} workspaces={workspaces} chats={chats} label={label} />
    )
  }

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
        {/* In the order Settings > Workspaces gives them, hidden ones left out. */}
        {sections.order.map((id) =>
          sections.hidden.includes(id) ? null : (
            <React.Fragment key={id}>{drawn[id]}</React.Fragment>
          )
        )}
      </div>
    </div>
  )
}
