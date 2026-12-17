// Forca fork: the Start box at the top of the left sidebar (fleet/plans/launcher-sidebar.md).
// A click opens the focused pane's "+" menu right under it: type a task, a URL, a file or a tab.
import React, { useCallback } from 'react'
import { Search } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { openStartBox, setStartBoxAnchor, useStartBox } from './start-box-store'

/** The name of the view new things open under while the menu is open. */
function useParentName(): string | null {
  const groupId = useStartBox((state) => state.groupId)
  const target = useStartBox((state) => state.target)
  const worktreeId = useAppStoreKey('activeWorktreeId')
  const pickShown = useCallback(
    (groups: AppState['groupsByWorktree']) =>
      worktreeId && groupId
        ? (groups[worktreeId]?.find((group) => group.id === groupId)?.activeTabId ?? null)
        : null,
    [worktreeId, groupId]
  )
  const shownId = useAppStoreKey('groupsByWorktree', pickShown)
  const id = target ?? shownId
  const pickName = useCallback(
    (tabs: AppState['unifiedTabsByWorktree']) => {
      const tab =
        worktreeId && id ? (tabs[worktreeId] ?? []).find((entry) => entry.id === id) : undefined
      return tab ? tab.customLabel || tab.label : null
    },
    [worktreeId, id]
  )
  return useAppStoreKey('unifiedTabsByWorktree', pickName)
}

export function SidebarStartBox(): React.JSX.Element {
  const t = useTranslate()
  const open = useStartBox((state) => state.groupId !== null)
  const alt = useStartBox((state) => state.alt)
  const parentName = useParentName()
  // While the menu is open, the box says where a new view lands. Agents always start a new room.
  const where = !open
    ? null
    : alt
      ? t('fleet.startBox.newRoom', 'Opens in a new room')
      : parentName
        ? t('fleet.startBox.under', 'Opens under {{name}}', { name: parentName })
        : null
  const anchorRef = useCallback((node: HTMLDivElement | null) => setStartBoxAnchor(node), [])

  return (
    <div className="px-2.5 pt-1 pb-1.5">
      <div ref={anchorRef} className="relative">
        <button
          type="button"
          data-testid="sidebar-start-box"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => openStartBox()}
          className={cn(
            'flex h-8 w-full min-w-0 items-center gap-2 rounded-[9px] border border-foreground/10 bg-foreground/[0.04] px-2.5 text-left text-[12.5px] text-muted-foreground shadow-sm hover:border-foreground/20 hover:text-foreground',
            open && 'border-foreground/25 text-foreground ring-2 ring-ring/30'
          )}
        >
          <Search className="size-3.5 shrink-0" />
          <span className="min-w-0 flex-1 truncate" data-testid="sidebar-start-box-where">
            {where ?? t('fleet.startBox.placeholder', 'Start a task, open a URL or file…')}
          </span>
          {where && !alt ? (
            <span
              className="shrink-0 text-[11px] text-muted-foreground"
              title={t('fleet.startBox.altHint', 'Hold ⌥ to open it in a new room')}
            >
              ⌥
            </span>
          ) : null}
        </button>
      </div>
    </div>
  )
}
