import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { openQuickChat } from '../chat-rooms/quick-chat/quick-chat-launch'
import { stepSpace, type SpaceId } from './spaces-model'
import { useSpaces } from './spaces-store'
import { colorsForGreySpaces } from './space-colors'
import {
  currentDock,
  shownSpace,
  spaceCatalog,
  spaceOfWorktree,
  spaceWorktrees
} from './space-data'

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

/** Where a new chat or thread in a space starts: the workspace in use when it is in that space,
 *  else the one used last. */
export function workspaceForNewChat(space: SpaceId): string | null {
  const state = useAppStore.getState()
  return spaceOfWorktree(state, state.activeWorktreeId) === space
    ? state.activeWorktreeId
    : landingWorktree(space)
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
    activateAndRevealWorkspace(target)
  }
}

/**
 * Starts a chat with the default agent in a space: in the workspace in use when it is in that
 * space, else the one used last. It opens the quick prompt over the chat on screen; nothing moves
 * until the person sends (fleet/chat-rooms/quick-chat).
 */
export function newChatInSpace(space: SpaceId): void {
  const state = useAppStore.getState()
  const target = workspaceForNewChat(space)
  if (!target) {
    return
  }
  useSpaces.getState().enter(space, target, Date.now())
  if (state.activeWorktreeId !== target) {
    activateAndRevealWorkspace(target)
  }
  openQuickChat(target)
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

/** ⇧⌘P: focus the spaces tree's filter box, or open the All spaces sheet when the sidebar is hidden. */
export function goToFleetSpace(): boolean {
  const spaces = useSpaces.getState()
  if (!spaces.on) {
    return false
  }
  if (spaces.finderShown && useAppStore.getState().sidebarOpen) {
    spaces.focusFinder()
  } else {
    spaces.setSheetOpen(true)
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
  let previous = followedFields(useAppStore.getState())
  sync(previous.activeWorktreeId)
  return subscribeAppStoreKeys(FOLLOWED_KEYS, () => {
    const state = followedFields(useAppStore.getState())
    const before = previous
    previous = state
    const catalogArrived =
      useSpaces.getState().current === null && spaceCatalog(state) !== spaceCatalog(before)
    if (state.activeWorktreeId !== before.activeWorktreeId || catalogArrived) {
      sync(state.activeWorktreeId)
    }
  })
}

// The active workspace and every field the space catalog is built from.
const FOLLOWED_KEYS = [
  'activeWorktreeId',
  'repos',
  'projectGroups',
  'worktreesByRepo',
  'folderWorkspaces'
] as const

function followedFields(state: AppState): Pick<AppState, (typeof FOLLOWED_KEYS)[number]> {
  const { activeWorktreeId, repos, projectGroups, worktreesByRepo, folderWorkspaces } = state
  return { activeWorktreeId, repos, projectGroups, worktreesByRepo, folderWorkspaces }
}

/** Projects still on the default grey get distinct palette colours, as the colour picker sets them. */
export function colorGreySpaces(only?: ReadonlySet<string>): void {
  const state = useAppStore.getState()
  for (const [id, badgeColor] of colorsForGreySpaces(state.repos, only)) {
    void state.updateRepo(id, { badgeColor })
  }
}

/** Spaces mode on or off, from settings, the sidebar menu or onboarding. On colours grey projects. */
export function setSpacesOn(on: boolean): void {
  const wasOn = useSpaces.getState().on
  useSpaces.getState().setOn(on)
  if (on && !wasOn) {
    colorGreySpaces()
  }
}

/** A project added while spaces mode is on gets its own colour too. */
export function colorNewProjects(): () => void {
  let known: Set<string> | null = null
  const check = (state: AppState): void => {
    if (!state.workspaceSessionReady) {
      return
    }
    if (!known) {
      known = new Set(state.repos.map((repo) => repo.id))
      return
    }
    const seen = known
    const added = state.repos.filter((repo) => !seen.has(repo.id)).map((repo) => repo.id)
    added.forEach((id) => seen.add(id))
    if (added.length > 0 && useSpaces.getState().on) {
      colorGreySpaces(new Set(added))
    }
  }
  const initial = useAppStore.getState()
  let repos = initial.repos
  let ready = initial.workspaceSessionReady
  check(initial)
  return subscribeAppStoreKeys(['repos', 'workspaceSessionReady'], () => {
    const state = useAppStore.getState()
    const changed = state.repos !== repos || state.workspaceSessionReady !== ready
    repos = state.repos
    ready = state.workspaceSessionReady
    if (changed) {
      check(state)
    }
  })
}
