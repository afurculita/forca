import React from 'react'
import { PinOff } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { cn } from '@/lib/class-names'
import type { AppState } from '@/store/types'
import { findWorktreeById } from '@/store/github/refresh/worktree-refresh'
import type { SpaceId } from '../../spaces/spaces-model'
import { KIND_ICONS } from '../../pane-tab-kinds/PaneAllowedTabsMenu'
import { paneTabKindOf, type PaneTabKind } from '../../pane-tab-kinds/pane-tab-kinds'
import { useSpaceTabPins } from './space-tab-pins-store'
import { showSpaceTabRef } from './space-tabs'
import { useSpaceSidePane } from './use-space-side-pane'
import type { SpaceTabRef } from './space-tab-pins'

const FIELDS = [
  'unifiedTabsByWorktree',
  'groupsByWorktree',
  'tabsByWorktree',
  'activeWorktreeId'
] as const

type TabsView = Readonly<Pick<AppState, (typeof FIELDS)[number]>>

type Row = {
  worktreeId: string
  tabId: string
  label: string
  kind: PaneTabKind
  pinned: boolean
  /** Its workspace's name, for a pinned tab from another workspace. */
  where: string | null
  shown: boolean
}

const EMPTY_PINS: readonly SpaceTabRef[] = []

/** The title the tab strip shows: a terminal or chat tab's live title, else the tab's own label. */
function tabTitle(
  state: TabsView,
  worktreeId: string,
  tab: { contentType: string; entityId: string; customLabel: string | null; label: string }
): string {
  const terminal =
    tab.contentType === 'terminal'
      ? state.tabsByWorktree[worktreeId]?.find((entry) => entry.id === tab.entityId)
      : undefined
  return tab.customLabel || terminal?.customTitle || terminal?.title || tab.label || 'Tab'
}

function tabRow(
  state: TabsView,
  ref: SpaceTabRef,
  pinned: boolean,
  paneWorktreeId: string | null
): Row | null {
  const tab = state.unifiedTabsByWorktree[ref.worktreeId]?.find((entry) => entry.id === ref.tabId)
  if (!tab) {
    return null
  }
  const group = state.groupsByWorktree[ref.worktreeId]?.find((entry) => entry.id === tab.groupId)
  const onScreen = ref.worktreeId === state.activeWorktreeId || ref.worktreeId === paneWorktreeId
  return {
    worktreeId: ref.worktreeId,
    tabId: tab.id,
    label: tabTitle(state, ref.worktreeId, tab),
    kind: paneTabKindOf(tab.contentType, tab.viewMode),
    pinned,
    // Workspace names rarely change; a fresh read on each redraw is enough.
    where: pinned
      ? (findWorktreeById(useAppStore.getState(), ref.worktreeId)?.displayName ?? null)
      : null,
    shown: onScreen && group?.activeTabId === tab.id
  }
}

/**
 * Space tabs that are not pages: the space folder's chats, terminals and files, then tabs of any
 * kind pinned from the space's other workspaces (tab right-click → Make it a space tab).
 */
export function SpaceTabRefRows({
  space,
  homeId
}: {
  space: SpaceId
  homeId: string | null
}): React.JSX.Element | null {
  const pins = useSpaceTabPins((state) => state.pins[space] ?? EMPTY_PINS)
  const pane = useSpaceSidePane()
  const paneWorktreeId = pane?.space === space ? pane.worktreeId : null
  // One string, so the list redraws only when a row changes.
  const json = useAppStoreFields(FIELDS, (state) => {
    const home = homeId
      ? (state.unifiedTabsByWorktree[homeId] ?? [])
          .filter((tab) => tab.contentType !== 'browser')
          .map((tab) => tabRow(state, { worktreeId: homeId, tabId: tab.id }, false, paneWorktreeId))
      : []
    const pinned = pins.map((pin) => tabRow(state, pin, true, paneWorktreeId))
    return JSON.stringify([...home, ...pinned].filter((row): row is Row => row !== null))
  })
  const rows = JSON.parse(json) as Row[]
  if (rows.length === 0) {
    return null
  }
  return (
    <div className="flex flex-col gap-px px-1">
      {rows.map((row) => {
        const Icon = KIND_ICONS[row.kind]
        const ref = { worktreeId: row.worktreeId, tabId: row.tabId }
        return (
          <div
            key={`${row.worktreeId}:${row.tabId}`}
            data-forca-space-tab-ref={row.tabId}
            data-forca-space-tab-pinned={row.pinned || undefined}
            role="button"
            tabIndex={0}
            onClick={() => showSpaceTabRef(space, ref, row.pinned)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                showSpaceTabRef(space, ref, row.pinned)
              }
            }}
            className={cn(
              'group flex h-7 min-w-0 cursor-default items-center gap-2 rounded-md px-1.5 text-[12.5px] text-foreground/85 outline-none hover:bg-accent/60 focus-visible:ring-1 focus-visible:ring-ring',
              row.shown && 'bg-accent text-foreground'
            )}
          >
            <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{row.label}</span>
            {row.where ? (
              <span className="max-w-[40%] shrink-0 truncate text-[11px] text-muted-foreground">
                {row.where}
              </span>
            ) : null}
            {row.pinned ? (
              <button
                type="button"
                aria-label="Remove from space tabs"
                title="Remove from space tabs (the tab stays open in its workspace)"
                onClick={(event) => {
                  event.stopPropagation()
                  useSpaceTabPins.getState().unpin(ref)
                }}
                className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-accent hover:text-foreground focus-visible:opacity-100"
              >
                <PinOff className="size-3.5" />
              </button>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

/** True when the space has tabs other than pages: the folder's chats, terminals, files, or pins. */
export function useHasSpaceTabRefs(space: SpaceId, homeId: string | null): boolean {
  const pins = useSpaceTabPins((state) => state.pins[space] ?? EMPTY_PINS)
  return useAppStoreFields(
    ['unifiedTabsByWorktree'],
    (state) =>
      (homeId
        ? (state.unifiedTabsByWorktree[homeId] ?? []).some((tab) => tab.contentType !== 'browser')
        : false) ||
      pins.some((pin) =>
        state.unifiedTabsByWorktree[pin.worktreeId]?.some((tab) => tab.id === pin.tabId)
      )
  )
}
