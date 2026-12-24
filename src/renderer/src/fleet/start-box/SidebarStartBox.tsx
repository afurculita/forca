// Forca fork: the Start box at the top of the left sidebar (fleet/plans/launcher-sidebar.md).
// A click opens the focused pane's "+" menu right under it: type a task, a URL, a file or a tab.
// With the own list on (fleet/plans/start-box-results.md), the box itself becomes the search field
// and the results cover the sidebar below it.
import React, { useCallback } from 'react'
import { GitBranch, Search, X } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { openStartBox, setStartBoxAnchor, startBoxNewRoom, useStartBox } from './start-box-store'
import { setStartBoxInChild, useStartBoxChild } from './start-box-child'
import { useWorktreeMap } from '@/store/slices/worktrees/listing/use-worktree-catalog'
import { useStartBoxParentName } from './use-start-box-landing'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useSidebarOnlyTabs } from '../no-tab-strip/use-sidebar-only-tabs'
import { StartBoxListLayer } from './StartBoxListLayer'
import { useCommandBoxFlag } from '../command-box/command-box-flag'

export function SidebarStartBox(): React.JSX.Element {
  const t = useTranslate()
  const open = useStartBox((state) => state.groupId !== null)
  const ownList = useStartBox((state) => state.ownList)
  const alt = useStartBox(startBoxNewRoom)
  // The ⌃ hint hides only while ⌥ is held, not for the plain box's own new room.
  const altHeld = useStartBox((state) => state.alt)
  const inChild = useStartBoxChild((state) => state.inChild) && open
  // With the command box, its card covers the box and shows "in a child" and its × itself.
  const cardShowsChild = useCommandBoxFlag((state) => state.on) && ownList
  const childPlace = useStartBoxChild((state) => state.place)
  const parentName = useStartBoxParentName()
  const activeWorktreeId = useAppStoreKey('activeWorktreeId')
  const workspaceName = useWorktreeMap().get(activeWorktreeId ?? '')?.displayName ?? ''
  // While the menu is open, the box says where a new view lands. Agents always start a new room.
  const where = !open
    ? null
    : inChild
      ? childPlace.kind === 'branch'
        ? t('fleet.childWorkspaces.inChildOf', 'In a child of {{name}}', { name: workspaceName })
        : t('fleet.childWorkspaces.inChildOfIn', 'In a child of {{name}} · in {{place}}', {
            name: workspaceName,
            place: childPlace.name
          })
      : alt
        ? t('fleet.startBox.newRoom', 'Opens in a new room')
        : parentName
          ? t('fleet.startBox.under', 'Opens under {{name}}', { name: parentName })
          : null
  // With no tab strip, upstream's "New agents start here" tour points here instead of at its "+".
  const tourTarget = useSidebarOnlyTabs(activeWorktreeId ?? '') && activeWorktreeId !== null
  const anchorRef = useCallback((node: HTMLDivElement | null) => setStartBoxAnchor(node), [])

  return (
    <div className="px-2.5 pt-1 pb-1.5">
      <div ref={anchorRef} className="relative">
        <button
          type="button"
          data-testid="sidebar-start-box"
          data-contextual-tour-target={tourTarget ? 'tab-create-menu' : undefined}
          aria-haspopup={ownList ? 'listbox' : 'menu'}
          aria-expanded={open}
          onClick={() => openStartBox()}
          className={cn(
            'flex h-8 w-full min-w-0 items-center gap-2 rounded-[9px] border border-foreground/10 bg-foreground/[0.04] px-2.5 text-left text-[12.5px] text-muted-foreground shadow-sm hover:border-foreground/20 hover:text-foreground',
            open && 'border-foreground/25 text-foreground ring-2 ring-ring/30'
          )}
        >
          {inChild ? (
            <GitBranch className="size-3.5 shrink-0 text-foreground" />
          ) : (
            <Search className="size-3.5 shrink-0" />
          )}
          <span className="min-w-0 flex-1 truncate" data-testid="sidebar-start-box-where">
            {where ?? t('fleet.startBox.placeholder', 'Start a task, open a URL or file…')}
          </span>
          {inChild ? <span className="w-4 shrink-0" /> : null}
          {where && !altHeld && !inChild ? (
            <span
              className="shrink-0 text-[11px] text-muted-foreground"
              title={t(
                'fleet.childWorkspaces.keyHint',
                '⌃Enter starts it in a new child workspace'
              )}
            >
              ⌃
            </span>
          ) : null}
          {where && !alt && !inChild ? (
            <span
              className="shrink-0 text-[11px] text-muted-foreground"
              title={t('fleet.startBox.altHint', 'Hold ⌥ to open it in a new room')}
            >
              ⌥
            </span>
          ) : null}
        </button>
        {inChild && !cardShowsChild ? (
          // A sibling, not inside the box's button: a button can't hold another.
          <button
            type="button"
            data-testid="sidebar-start-box-child-off"
            aria-label={t('fleet.childWorkspaces.startHere', 'Start it here instead')}
            title={t('fleet.childWorkspaces.startHere', 'Start it here instead')}
            // The box's menu closes on a press outside it; this press only turns "in a child" off.
            onPointerDown={(event) => {
              event.preventDefault()
              event.stopPropagation()
            }}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setStartBoxInChild(false)}
            className="absolute top-1/2 right-2 grid size-4 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        ) : null}
        {open && ownList ? <StartBoxListLayer where={where} /> : null}
      </div>
    </div>
  )
}
