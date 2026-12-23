// Forca fork (fleet/plans/launcher-sidebar.md, step 4): where the open Start box would put a new
// view, for the box's own line and the dashed "lands here" row in the sidebar trees.
import { useCallback } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { startBoxNewRoom, useStartBox } from './start-box-store'

/** The view new things open under: the picked row, else the view on screen in the menu's pane. */
export function useStartBoxParentId(): string | null {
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
  return groupId ? (target ?? shownId) : null
}

export function useStartBoxParentName(): string | null {
  const worktreeId = useAppStoreKey('activeWorktreeId')
  const id = useStartBoxParentId()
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

export type StartBoxLanding = { newRoom: true } | { newRoom: false; parentTabId: string }

/** Where a new view would land in this workspace while the box is open, else null. */
export function useStartBoxLanding(worktreeId: string): StartBoxLanding | null {
  const open = useStartBox((state) => state.groupId !== null)
  const newRoom = useStartBox(startBoxNewRoom)
  const active = useAppStoreKey('activeWorktreeId')
  const parentTabId = useStartBoxParentId()
  if (!open || active !== worktreeId) {
    return null
  }
  if (newRoom) {
    return { newRoom: true }
  }
  return parentTabId ? { newRoom: false, parentTabId } : null
}
