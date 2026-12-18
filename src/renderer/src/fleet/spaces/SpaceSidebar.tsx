import React, { useEffect, useState } from 'react'
import { FleetWorkSection } from '../trackers/sidebar/FleetWorkSection'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { useTranslate } from '@/i18n/use-translate'
import { CompactAgentRow } from '../session-recap/CompactAgentRowWithRecap'
import { FLEET_SPACE_SWIPE_ATTR } from '../../../../shared/fleet/spaces/space-swipe'
import { isWaitingForYou } from './spaces-model'
import { useSpaces } from './spaces-store'
import {
  useShownSpace,
  useSpaceList,
  useSpaceRows,
  type SpaceInfo,
  type SpaceRows
} from './space-data'
import { switchToSpace } from './space-actions'
import { SpaceDock } from './SpaceDock'
import { SidebarCommands } from '../sidebar-commands/SidebarCommands'
import { SpaceSquare } from './SpaceIcon'
import { SpaceFavorites } from './SpaceFavorites'
import { openChat, SectionLabel } from './SpaceRows'
import { SpaceOverview } from './SpaceOverview'
import { SpaceDragContext } from './SpaceDragContext'
import { useSpaceActivity, useSpaceTaskLoader } from './space-tasks'
import { SidebarStartBox } from '../start-box/SidebarStartBox'
import { FORCA_START_BOX_IN_SIDEBAR } from '../start-box/start-box-flag'
import { UnsortedLinks } from '../link-routing/UnsortedLinks'

/** A minute clock for the rows' ages and for when finished chats leave Today. */
function useMinuteClock(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(
    () => installWindowVisibilityInterval({ run: () => setNow(Date.now()), intervalMs: 60_000 }),
    []
  )
  return now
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

/** Spaces mode: the space on screen (Tabs, Chats, Folders), with the dock at the bottom. */
export function SpaceSidebar(): React.JSX.Element {
  const spaces = useSpaceList()
  const shownId = useShownSpace()
  const rows = useSpaceRows()
  const now = useMinuteClock()
  useSpaceTaskLoader()
  const activity = useSpaceActivity(rows)
  const needsYouOn = useSpaces((state) => state.needsYou)
  const swipeOn = useSpaces((state) => state.swipeOn)
  const swipe = useSpaces((state) => state.swipe)
  const shown = spaces.find((space) => space.id === shownId) ?? null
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
      <SpaceDragContext>
        <div
          className="relative flex min-h-0 flex-1 flex-col"
          style={
            slide
              ? { transform: `translateX(${slide}px)`, opacity: 1 - Math.abs(slide) / 80 }
              : undefined
          }
        >
          {shown ? (
            <SpaceOverview
              space={shown}
              spaces={spaces}
              rows={rows}
              activity={activity}
              now={now}
              head={FORCA_START_BOX_IN_SIDEBAR ? <SidebarStartBox /> : null}
              top={
                <>
                  <SpaceFavorites />
                  <UnsortedLinks />
                  {needsYouOn ? (
                    <NeedsYou rows={rows} shown={shownId} spaces={spaces} now={now} />
                  ) : null}
                  <FleetWorkSection />
                </>
              }
            />
          ) : (
            <div className="flex-1" />
          )}
        </div>
        <SidebarCommands />
        <SpaceDock spaces={spaces} rows={rows} shown={shownId} activity={activity} />
      </SpaceDragContext>
    </div>
  )
}
