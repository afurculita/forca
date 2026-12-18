// Forca fork (fleet/plans/launcher-sidebar.md, step 3): the room watcher's seam for tabs started
// from the Start box. A pick in the menu notes where the next new tab goes; the watcher applies it.
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { isSharedTab, workspaceOwners } from '../chat-rooms/tab-owner-model'
import { useChatTabOwners } from '../chat-rooms/tab-owner-store'
import { useLooseTrees } from '../chat-rooms/loose-tree-store'
import {
  livePlacement,
  placeStartBoxTab,
  type StartBoxBackground,
  type StartBoxPlacement
} from './start-box-placement-model'
import { keepStartBoxTabInBackground } from './start-box-background'

let pending: StartBoxPlacement | null = null

export function noteStartBoxPlacement(
  placement: (
    | { worktreeId: string; mode: 'new-room' }
    | { worktreeId: string; mode: 'under'; parentTabId: string }
  ) & { background?: StartBoxBackground }
): void {
  pending = { ...placement, at: Date.now() }
}

export function hasStartBoxPlacement(worktreeId: string): boolean {
  return livePlacement(pending, worktreeId, Date.now()) !== null
}

/** Places a new tab started from the Start box. False leaves it to the room watcher's own rules. */
export function placeNewTabFromStartBox(state: AppState, worktreeId: string, tab: Tab): boolean {
  const placement = livePlacement(pending, worktreeId, Date.now())
  if (!placement) {
    return false
  }
  pending = null
  if (placement.background) {
    keepStartBoxTabInBackground(worktreeId, placement.background, tab.id)
  }
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const parentTab =
    placement.mode === 'under'
      ? (state.unifiedTabsByWorktree[worktreeId] ?? []).find(
          (entry) => entry.id === placement.parentTabId
        )
      : undefined
  const result = placeStartBoxTab({
    placement,
    tab,
    parentTab,
    links: owners.links,
    parentShared: parentTab ? isSharedTab(owners, parentTab.id) : false
  })
  switch (result.kind) {
    case 'own-room':
      return true
    case 'link':
      useChatTabOwners.getState().link(worktreeId, tab.id, result.chat, 'user', {
        from: result.from
      })
      return true
    case 'loose':
      useLooseTrees.getState().add(worktreeId, tab.id, result.parent)
      return true
    case 'default':
      return false
  }
}
