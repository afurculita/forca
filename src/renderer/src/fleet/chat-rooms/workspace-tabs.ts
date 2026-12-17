import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import {
  applyTabDropAsToday,
  dropTabThroughLayoutOwner,
  type TabDrop
} from '@/runtime/workspace-layout/commands/tab-group-layout-owner-commands'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'

// Main owns the layout and answers a move with a frame; give up waiting after this.
const MOVE_WAIT_MS = 3_000

export function findTab(
  state: Pick<AppState, 'unifiedTabsByWorktree'>,
  worktreeId: string,
  tabId: string
): Tab | undefined {
  return (state.unifiedTabsByWorktree[worktreeId] ?? []).find((tab) => tab.id === tabId)
}

/**
 * The first tab that matches in this window's own workspaces. A teammate's workspace on view sits
 * in the same map under a person key; its tabs are not ours to own or arrange.
 */
export function findOwnTab(
  tabsByWorkspace: Readonly<Record<string, readonly Tab[]>>,
  match: (tab: Tab) => boolean
): { worktreeId: string; tab: Tab } | null {
  for (const [worktreeId, tabs] of ownWorkspaceEntries(tabsByWorkspace)) {
    const tab = tabs.find(match)
    if (tab) {
      return { worktreeId, tab }
    }
  }
  return null
}

/**
 * Moves a tab the way a drag does: through main, which owns the layout, or here when main hands
 * it back or is not asked. A move made only here would be drawn over by main's next frame.
 * `refused` runs when the move cannot happen, such as a pane that takes other tab kinds only; when
 * it is given, main does not select the moved tab, so the caller does.
 */
export function dropTabLikeDrag(worktreeId: string, drop: TabDrop, refused?: () => void): void {
  const here = (): void => {
    if (!applyTabDropAsToday(worktreeId, drop)) {
      refused?.()
    }
  }
  const completion = refused ? { refused, moveHere: here } : undefined
  if (!dropTabThroughLayoutOwner(worktreeId, drop, completion)) {
    here()
  }
}

/** Calls `done` once `landed` holds for the store (main answers a move with a frame), or the wait runs out. */
export function whenTabsLand(
  landed: (state: Pick<AppState, 'unifiedTabsByWorktree' | 'groupsByWorktree'>) => boolean,
  done: () => void
): void {
  if (landed(useAppStore.getState())) {
    done()
    return
  }
  let timer: ReturnType<typeof setTimeout> | null = null
  const finish = (): void => {
    stop()
    if (timer !== null) {
      clearTimeout(timer)
    }
    done()
  }
  const stop = subscribeAppStoreKeys(['unifiedTabsByWorktree', 'groupsByWorktree'], () => {
    if (landed(useAppStore.getState())) {
      finish()
    }
  })
  timer = setTimeout(finish, MOVE_WAIT_MS)
}
