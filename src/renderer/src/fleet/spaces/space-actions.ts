import { useAppStore } from '@/store/index'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { stepSpace, type SpaceId } from './spaces-model'
import { useSpaces } from './spaces-store'
import { currentDock, shownSpace, spaceOfWorktree, spaceWorktrees } from './space-data'

/** The workspace to open in a space: the one used last, else a pinned one, else the newest. */
function landingWorktree(space: SpaceId): string | null {
  const state = useAppStore.getState()
  const worktrees = spaceWorktrees(state, space)
  const last = useSpaces.getState().lastWorktree[space]
  if (last && worktrees.some((worktree) => worktree.id === last)) {
    return last
  }
  const sorted = [...worktrees].sort(
    (a, b) => Number(b.isPinned) - Number(a.isPinned) || b.lastActivityAt - a.lastActivityAt
  )
  return sorted[0]?.id ?? null
}

/** Shows a space in the sidebar and opens the workspace used last in it. */
export function switchToSpace(space: SpaceId): void {
  const state = useAppStore.getState()
  if (shownSpace(state, useSpaces.getState().current) === space) {
    return
  }
  const target = landingWorktree(space)
  useSpaces.getState().enter(space, target, Date.now())
  if (target && state.activeWorktreeId !== target) {
    activateAndRevealWorktree(target)
  }
}

/** ⌘1–9 seam: in spaces mode the digit picks a space in dock order. False outside spaces mode. */
export function jumpToFleetSpace(index: number): boolean {
  if (!useSpaces.getState().on) {
    return false
  }
  const target = currentDock(useAppStore.getState())[index]
  if (target) {
    switchToSpace(target)
  }
  return true
}

/** The swipe over the sidebar: the next (1) or previous (-1) space in the dock. */
export function stepFleetSpace(direction: 1 | -1): void {
  const state = useAppStore.getState()
  const next = stepSpace(
    currentDock(state),
    shownSpace(state, useSpaces.getState().current),
    direction
  )
  if (next) {
    switchToSpace(next)
  }
}

/** Keeps the space on screen in step with the active workspace, wherever it was opened from. */
export function followActiveWorkspace(): () => void {
  const sync = (worktreeId: string | null): void => {
    const space = spaceOfWorktree(useAppStore.getState(), worktreeId)
    if (space) {
      useSpaces.getState().enter(space, worktreeId, Date.now())
    }
  }
  sync(useAppStore.getState().activeWorktreeId)
  return useAppStore.subscribe((state, previous) => {
    const catalogArrived =
      useSpaces.getState().current === null &&
      selectWorktreesByRepo(state) !== selectWorktreesByRepo(previous)
    if (state.activeWorktreeId !== previous.activeWorktreeId || catalogArrived) {
      sync(state.activeWorktreeId)
    }
  })
}
