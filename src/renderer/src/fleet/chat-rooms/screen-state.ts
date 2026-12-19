import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatRoomView, findRoomSplit, layoutLeaves, type ChatRoomPanes } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { roomRightPanes } from './room-right-panes'
import { hasPart, placeSplitParts, type OutsideSplit } from './outside-split-model'
import {
  isPaneOnScreen,
  screenAfterArrange,
  screenFromFocus,
  type Screen,
  type ScreenPanes
} from './screen-model'
import { useScreens } from './screen-store'
import { findSplit } from './split-store'
import type { ChatKey } from './tab-owner-model'

type ScreenAppState = Pick<
  AppState,
  'groupsByWorktree' | 'unifiedTabsByWorktree' | 'layoutByWorktree' | 'activeGroupIdByWorktree'
>

/**
 * Where things sit, from a room in the room's left pane (or none) and the layout. With `split`
 * (the split on screen), also the panes its cards draw; `groupOfTab` finds an own thing's pane.
 */
export function screenPanesFrom(
  layout: TabGroupLayoutNode | undefined,
  room: (ChatRoomPanes & { chat: ChatKey }) | null,
  split?: { split: OutsideSplit; groupOfTab: (tabId: string) => string | undefined } | null
): ScreenPanes {
  const roomPanes = room ? [room.left, ...roomRightPanes(layout, room)] : []
  const allPanes = layout ? layoutLeaves(layout) : []
  // Drawn with the room: its split's panes; with no clean split to fill (a pane split off the
  // room's chat pane), the whole layout is drawn, so every pane is.
  const region = room ? findRoomSplit(layout, room) : null
  const roomRegion = region ? layoutLeaves(region.node) : allPanes
  const panes: ScreenPanes = { roomChat: room?.chat ?? null, roomPanes, allPanes, roomRegion }
  if (!split) {
    return panes
  }
  const placed = placeSplitParts({
    split: split.split,
    roomChat: panes.roomChat,
    roomPanes,
    groupOfTab: split.groupOfTab
  })
  return {
    ...panes,
    split: {
      roomPanes: placed.some((part) => part.kind === 'room') ? roomRegion : [],
      tabs: placed.flatMap((part) =>
        part.kind === 'tab' ? [{ tabId: part.tabId, groupId: part.groupId }] : []
      )
    }
  }
}

/** The split the workspace's screen shows, or null. */
export function splitOnScreen(worktreeId: string): OutsideSplit | null {
  const screen = useScreens.getState().screens[worktreeId]
  return screen?.kind === 'split' ? findSplit(worktreeId, screen.id) : null
}

export function screenPanesOf(state: ScreenAppState, worktreeId: string): ScreenPanes {
  const split = splitOnScreen(worktreeId)
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  return screenPanesFrom(
    state.layoutByWorktree[worktreeId],
    chatRoomView(state, useChatRooms.getState(), worktreeId),
    split ? { split, groupOfTab: (tabId) => tabs.find((tab) => tab.id === tabId)?.groupId } : null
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
  const split = splitOnScreen(worktreeId)
  const inSplit = !!split && hasPart(split, { kind: 'room', chat })
  useScreens
    .getState()
    .setScreen(worktreeId, screenAfterArrange(screen, chat, { ...opts, inSplit }))
}
