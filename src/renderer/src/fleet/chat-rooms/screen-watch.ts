import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { useChatRooms } from './chat-room-store'
import { layoutLeaves } from './chat-room-model'
import {
  focusBackOnScreen,
  followRoomChat,
  freshlyVisitedTab,
  isPaneOnScreen,
  needsWatchWithoutRoom,
  screenAfterVisit,
  screenWithNewPanes
} from './screen-model'
import { screenOf, screenPanesOf } from './screen-state'
import { useScreens } from './screen-store'

// Forca fork: the thin watch over the screen model (screen-model.ts). It replaces the room's
// "fills the window" flag, which turned off by itself whenever focus left the room's two panes.

type ScreenWatchState = Pick<
  AppState,
  'groupsByWorktree' | 'unifiedTabsByWorktree' | 'layoutByWorktree' | 'activeGroupIdByWorktree'
>

function changedFor(state: ScreenWatchState, previous: ScreenWatchState, id: string): boolean {
  return (
    state.groupsByWorktree[id] !== previous.groupsByWorktree[id] ||
    state.unifiedTabsByWorktree[id] !== previous.unifiedTabsByWorktree[id] ||
    state.layoutByWorktree[id] !== previous.layoutByWorktree[id] ||
    state.activeGroupIdByWorktree[id] !== previous.activeGroupIdByWorktree[id]
  )
}

/** Focus that landed out of sight by itself goes back to a pane on screen. */
function bringFocusBack(worktreeId: string, before: string | undefined): void {
  const state = useAppStore.getState()
  const panes = screenPanesOf(state, worktreeId)
  const target = focusBackOnScreen(
    screenOf(state, worktreeId, panes),
    panes,
    state.activeGroupIdByWorktree[worktreeId],
    before
  )
  if (target) {
    state.focusGroup(worktreeId, target)
  }
}

/** A chat tab that was not there before this change: one the person just started. */
function isNewChat(
  previous: ScreenWatchState,
  state: ScreenWatchState,
  worktreeId: string,
  tabId: string
): boolean {
  const tab = state.unifiedTabsByWorktree[worktreeId]?.find((entry) => entry.id === tabId)
  return (
    tab?.contentType === 'agent-session' &&
    !(previous.unifiedTabsByWorktree[worktreeId] ?? []).some((entry) => entry.id === tabId)
  )
}

/**
 * After each change to a workspace with room panes: a tab the person went to on purpose brings its
 * side on screen; focus moving by itself never changes the screen, and is brought back when it
 * lands out of sight.
 */
export function settleScreens(state: ScreenWatchState, previous: ScreenWatchState): void {
  // Workspaces with room panes, and those showing a split or one own thing alone (FOR-462).
  // Both may hold no room, and the next click must still change what they show.
  const screens = useScreens.getState().screens
  const watched = new Set([
    ...Object.keys(useChatRooms.getState().panes),
    ...Object.keys(screens).filter((id) => needsWatchWithoutRoom(screens[id]))
  ])
  for (const worktreeId of watched) {
    if (!changedFor(state, previous, worktreeId)) {
      continue
    }
    const panes = screenPanesOf(state, worktreeId)
    const before = previous.layoutByWorktree[worktreeId]
    // A pane the person split off one on screen shows with it.
    let screen = screenWithNewPanes(
      screenOf(state, worktreeId, panes),
      panes,
      before ? layoutLeaves(before) : undefined
    )
    const visited = freshlyVisitedTab(
      previous.unifiedTabsByWorktree[worktreeId],
      state.unifiedTabsByWorktree[worktreeId]
    )
    if (visited) {
      screen = screenAfterVisit(screen, panes, visited.groupId, visited.id, {
        alone: isNewChat(previous, state, worktreeId, visited.id)
      })
    }
    screen = followRoomChat(screen, panes)
    // Saved once a room is laid out; before that every pane shows anyway, and the tabs of a
    // workspace still loading must not overwrite what was saved for it.
    if (panes.roomChat || useScreens.getState().screens[worktreeId]) {
      useScreens.getState().setScreen(worktreeId, screen)
    }
    const focused = state.activeGroupIdByWorktree[worktreeId]
    if (focused && !isPaneOnScreen(screen, panes, focused)) {
      const before = previous.activeGroupIdByWorktree[worktreeId]
      // After this update settles: a visit stamped right after a focus move counts first.
      queueMicrotask(() => bringFocusBack(worktreeId, before))
    }
  }
}
