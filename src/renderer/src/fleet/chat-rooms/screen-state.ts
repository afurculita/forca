import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatSideView, findRoomSplit, layoutLeaves, type ChatRoomPanes } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { roomRightPanes } from './room-right-panes'
import { hasPart, placeSplitParts, type OutsideSplit } from './outside-split-model'
import {
  isPaneOnScreen,
  screenAfterArrange,
  screenDrawing,
  screenFromFocus,
  type Screen,
  type ScreenPanes
} from './screen-model'
import { useScreens } from './screen-store'
import { findSplit } from './split-store'
import type { ChatKey, TabOwnerLink } from './tab-owner-model'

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

/**
 * The layout drawn while a room is on screen alone: its split, with the split's place in the real
 * layout (dividers save their size by place). Null when the room's split is the whole layout
 * already, or is not in it.
 */
export function roomAloneLayout(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes
): { layout: TabGroupLayoutNode; path: string } | null {
  const found = findRoomSplit(layout, panes)
  return found && found.path !== '' ? { layout: found.node, path: found.path } : null
}

/** The split the workspace's screen shows, or null. */
export function splitOnScreen(worktreeId: string): OutsideSplit | null {
  const screen = useScreens.getState().screens[worktreeId]
  return screen?.kind === 'split' ? findSplit(worktreeId, screen.id) : null
}

/**
 * The chat the screen model treats as the room: the chat in the room panes' left pane, a room or a
 * plain chat (FOR-463). A plain chat fills the screen too, alone while its right side is empty.
 */
export function screenChatOf(
  state: Pick<AppState, 'groupsByWorktree' | 'unifiedTabsByWorktree'>,
  worktreeId: string
): (ChatRoomPanes & { chat: ChatKey }) | null {
  const side = chatSideView(state, useChatRooms.getState(), worktreeId)
  return side ? { left: side.left, right: side.right, chat: side.chat } : null
}

export function screenPanesOf(state: ScreenAppState, worktreeId: string): ScreenPanes {
  const split = splitOnScreen(worktreeId)
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  return screenPanesFrom(
    state.layoutByWorktree[worktreeId],
    screenChatOf(state, worktreeId),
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

/**
 * The tabs on screen now (fleet/plans/simple-screens.md, "One highlight style, one meaning"): the
 * selected tab of each pane the screen draws, and each own thing a split card shows. One per part,
 * so the sidebar lights one row per part. Empty while another workspace is on screen. `hidden`:
 * panes the drawn layout leaves out (other rooms' own parts, a folded bottom pane). `owners`: a
 * room's right side never draws another chat's tab (the strip leaves it out and the side folds or
 * says "Nothing open yet"), so such a tab selected there is not on screen (FOR-463).
 */
export function onScreenTabIds(input: {
  state: ScreenAppState & Pick<AppState, 'activeWorktreeId'>
  worktreeId: string
  room: (ChatRoomPanes & { chat: ChatKey }) | null
  screen: Screen | undefined
  split: OutsideSplit | null
  hidden: ReadonlySet<string>
  owners?: {
    links: Readonly<Record<string, Pick<TabOwnerLink, 'chat'>>>
    shared: Readonly<Record<string, unknown>>
  }
}): string[] {
  const { state, worktreeId, room, split, hidden, owners } = input
  if (state.activeWorktreeId !== worktreeId) {
    return []
  }
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  const panes = screenPanesFrom(
    state.layoutByWorktree[worktreeId],
    room,
    split ? { split, groupOfTab: (tabId) => tabs.find((tab) => tab.id === tabId)?.groupId } : null
  )
  const screen = input.screen ?? screenFromFocus(panes, state.activeGroupIdByWorktree[worktreeId])
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const otherChats = (groupId: string, tabId: string): boolean => {
    if (!room || !owners || groupId === room.left || !panes.roomPanes.includes(groupId)) {
      return false
    }
    const owner = owners.links[tabId]?.chat
    return !!owner && owner !== room.chat && !Object.hasOwn(owners.shared, tabId)
  }
  const selectedIn = (shown: (groupId: string) => boolean): string[] =>
    groups.flatMap((group) =>
      group.activeTabId &&
      !hidden.has(group.id) &&
      shown(group.id) &&
      !otherChats(group.id, group.activeTabId)
        ? [group.activeTabId]
        : []
    )
  const cards = screenDrawing(screen, panes) === 'split' ? panes.split : undefined
  if (cards) {
    // A card of an own thing shows that thing, whatever else its pane holds.
    return [
      ...selectedIn((groupId) => cards.roomPanes.includes(groupId)),
      ...cards.tabs.map((tab) => tab.tabId)
    ]
  }
  return selectedIn((groupId) => isPaneOnScreen(screen, panes, groupId))
}

/** Whether the chat in the room's left pane (room or plain chat) is on screen, alone or in a split. */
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
