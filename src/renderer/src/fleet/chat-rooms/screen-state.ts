import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatRoomView, findRoomSplit, layoutLeaves, type ChatRoomPanes } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { roomRightPanes } from './room-right-panes'
import {
  isPaneOnScreen,
  screenAfterArrange,
  screenFromFocus,
  type Screen,
  type ScreenPanes
} from './screen-model'
import { useScreens } from './screen-store'
import type { ChatKey } from './tab-owner-model'

type ScreenAppState = Pick<
  AppState,
  'groupsByWorktree' | 'unifiedTabsByWorktree' | 'layoutByWorktree' | 'activeGroupIdByWorktree'
>

/** Where things sit, from a room in the room's left pane (or none) and the layout. */
export function screenPanesFrom(
  layout: TabGroupLayoutNode | undefined,
  room: (ChatRoomPanes & { chat: ChatKey }) | null
): ScreenPanes {
  const roomPanes = room ? [room.left, ...roomRightPanes(layout, room)] : []
  const allPanes = layout ? layoutLeaves(layout) : []
  // Drawn with the room: its split's panes; with no clean split to fill (a pane split off the
  // room's chat pane), the whole layout is drawn, so every pane is.
  const region = room ? findRoomSplit(layout, room) : null
  return {
    roomChat: room?.chat ?? null,
    roomPanes,
    allPanes,
    roomRegion: region ? layoutLeaves(region.node) : allPanes
  }
}

export function screenPanesOf(state: ScreenAppState, worktreeId: string): ScreenPanes {
  return screenPanesFrom(
    state.layoutByWorktree[worktreeId],
    chatRoomView(state, useChatRooms.getState(), worktreeId)
  )
}

/** The workspace's saved screen; with none saved yet, the side the focus is on. */
export function screenOf(state: ScreenAppState, worktreeId: string, panes?: ScreenPanes): Screen {
  return (
    useScreens.getState().screens[worktreeId] ??
    screenFromFocus(
      panes ?? screenPanesOf(state, worktreeId),
      state.activeGroupIdByWorktree[worktreeId]
    )
  )
}

/** Whether a pane is out of sight now, behind what the screen shows. */
export function isPaneHiddenByScreen(
  state: ScreenAppState,
  worktreeId: string,
  groupId: string
): boolean {
  const panes = screenPanesOf(state, worktreeId)
  return !isPaneOnScreen(screenOf(state, worktreeId, panes), panes, groupId)
}

/** Whether the room in the room's left pane is on screen (alone, or in a split). */
export function isRoomOnScreen(worktreeId: string): boolean {
  const state = useAppStore.getState()
  const panes = screenPanesOf(state, worktreeId)
  const left = panes.roomPanes[0]
  return !!left && isPaneOnScreen(screenOf(state, worktreeId, panes), panes, left)
}

/** A room was laid out: see screenAfterArrange. */
export function settleScreenAfterArrange(
  worktreeId: string,
  chat: ChatKey,
  opts: { show: boolean; wasOnScreen: boolean }
): void {
  const screen = screenOf(useAppStore.getState(), worktreeId)
  useScreens.getState().setScreen(worktreeId, screenAfterArrange(screen, chat, opts))
}
