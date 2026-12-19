import { useMemo } from 'react'
import { useAppStoreFields, useAppStoreKey, useAppStoreKeyWhen } from '@/store/use-app-store-keys'
import type { TabGroupWorktreeSnapshot } from '@/components/tab-group/workspace-model/useTabGroupItemProjections'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  foldRoomSplit,
  leftPaneChat,
  chatSideTabIds,
  type ChatRoomView,
  type ChatSideView
} from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { ownPanesShown, screenDrawing, screenFromFocus } from './screen-model'
import { roomAloneLayout, screenPanesFrom } from './screen-state'
import { useScreens } from './screen-store'
import { pruneLayout } from './drawn-split-paths'
import { splitCardsFor, useScreenSplit, useSplitTabPanes } from './use-split-cards'
import { isLooseTab } from './loose-tab-model'
import { roomRightPanes } from './room-right-panes'
import { useRoomHiddenPanes } from './use-room-hidden-panes'
import { useShallow } from '@/store/shallow'
import { isChatKey, workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { useSharedSectionFolded } from './shared-strip-fold-store'
import { stripTabIds } from './shared-tabs-model'
import { useTabChat } from '../tab-chat/tab-chat-store'
import { dropRoomChatPane } from '../tab-chat/room-float-model'

/** The room on screen in a workspace, or null. Re-renders only when the answer changes. */
export function useChatRoomView(worktreeId: string): ChatRoomView | null {
  const side = useChatSideView(worktreeId)
  return useMemo(() => {
    if (!side?.room) {
      return null
    }
    const { chat, chatTabId, left, right } = side
    return { worktreeId, chat, chatTabId, left, right }
  }, [side, worktreeId])
}

/**
 * The chat in the left room pane, room or not, or null. Re-renders only when the answer changes:
 * it reads this workspace's panes and the one chat's room flag, not the whole saved room map.
 */
export function useChatSideView(worktreeId: string): ChatSideView | null {
  const panes = useChatRooms((s) => s.panes[worktreeId])
  const key = useAppStoreFields(['groupsByWorktree', 'unifiedTabsByWorktree'], (state) => {
    const left = leftPaneChat(
      state.groupsByWorktree[worktreeId] ?? [],
      state.unifiedTabsByWorktree[worktreeId] ?? [],
      panes
    )
    return left ? `${left.chat}\0${left.chatTabId}\0${left.shownAsChat ? 1 : 0}` : ''
  })
  const [chat, chatTabId, shownAsChat] = key ? key.split('\0') : []
  const room = useChatRooms((s) => !!chat && isChatKey(chat) && s.rooms[chat]?.on === true)
  return useMemo(() => {
    if (!panes || !chat || !isChatKey(chat) || !chatTabId || (shownAsChat !== '1' && !room)) {
      return null
    }
    return { worktreeId, chat, chatTabId, left: panes.left, right: panes.right, room }
  }, [chat, chatTabId, panes, room, shownAsChat, worktreeId])
}

/**
 * The panes on the right side of the chat on screen: the right pane and any pane it was split
 * into. Empty with no chat on the left.
 */
export function useRoomRightPanes(
  worktreeId: string,
  view: Pick<ChatSideView, 'left' | 'right'> | null
): string[] {
  const left = view?.left
  const right = view?.right
  const key = useAppStoreKey('layoutByWorktree', (layoutByWorktree) =>
    left && right ? roomRightPanes(layoutByWorktree[worktreeId], { left, right }).join('\0') : ''
  )
  return useMemo(() => (key ? key.split('\0') : []), [key])
}

/**
 * The tabs a right-side pane shows for the chat on the left: shared tabs first, then its own (see
 * chatSideTabIds). `groupId`: which right-side pane, the right
 * pane by default. Empty with no chat on the left.
 */
export function useChatSideTabIds(
  worktreeId: string,
  view: ChatSideView | null,
  groupId?: string
): string[] {
  const paneId = groupId ?? view?.right
  const links = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).links)
  const shared = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).shared)
  return useAppStoreFields(
    ['groupsByWorktree'],
    useShallow((state) =>
      view
        ? chatSideTabIds({
            order:
              state.groupsByWorktree[worktreeId]?.find((group) => group.id === paneId)?.tabOrder ??
              [],
            links,
            shared,
            chat: view.chat
          })
        : []
    )
  )
}

/**
 * Strip seam: each right-side room pane's strip shows only the tabs of the chat on the left, room or
 * plain chat, plus shared tabs. Other chats' tabs, and pages no chat owns, stay in the pane (so
 * pages keep their webviews) but are left out. A folded shared section leaves its tabs out too.
 */
export function useChatRoomStripTabs(
  worktreeId: string,
  groupId: string,
  state: TabGroupWorktreeSnapshot
): TabGroupWorktreeSnapshot {
  const view = useChatSideView(worktreeId)
  const isRight = useRoomRightPanes(worktreeId, view).includes(groupId)
  const shown = useChatSideTabIds(worktreeId, isRight ? view : null, groupId)
  const shared = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).shared)
  const folded = useSharedSectionFolded(groupId)
  return useMemo(() => {
    if (!isRight) {
      return state
    }
    const keep = new Set(stripTabIds(shown, shared, folded))
    // A folded section still draws the shared tab on screen, so the pane never loses its open tab.
    const active = state.groups.find((group) => group.id === groupId)?.activeTabId
    if (active && shown.includes(active)) {
      keep.add(active)
    }
    return {
      ...state,
      groupTabs: state.groupTabs.filter((tab) => keep.has(tab.id)),
      groups: state.groups.map((group) =>
        group.id === groupId
          ? // `shown` is the pane's order with shared tabs first, so they draw as one section
            // wherever they sit in the pane (a tab moved in from a closed split lands last).
            { ...group, tabOrder: shown.filter((id) => keep.has(id)) }
          : group
      )
    }
  }, [folded, groupId, isRight, shared, shown, state])
}

/**
 * The plain chat on the left whose side is folded: the right pane shows nothing for it. Else null.
 * A room never folds: its empty side says "Nothing open yet" (ChatRoomEmptySide), so a new room
 * looks like a room from the start.
 */
export function useFoldedChatSide(worktreeId: string): ChatSideView | null {
  const view = useChatSideView(worktreeId)
  const shownCount = useChatSideTabIds(worktreeId, view).length
  const picked = useLoosePagePicked(worktreeId, view)
  return view && !view.room && shownCount === 0 && !picked ? view : null
}

/**
 * The room on screen whose right side has nothing to show yet. Else null. A page no chat owns,
 * picked by the person, fills the room alone instead (room-loose-view.ts).
 */
export function useEmptyChatRoomSide(worktreeId: string): ChatSideView | null {
  const view = useChatSideView(worktreeId)
  const shownCount = useChatSideTabIds(worktreeId, view).length
  const picked = useLoosePagePicked(worktreeId, view)
  const viewOnly = useChatRooms((s) => s.sideOnly[worktreeId] === 'view')
  return view?.room && shownCount === 0 && !(picked && viewOnly) ? view : null
}

/** The right pane is focused on a page no chat owns: the person picked it there. */
function useLoosePagePicked(worktreeId: string, view: ChatSideView | null): boolean {
  const right = view?.right
  const links = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).links)
  const shared = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).shared)
  return useAppStoreFields(
    ['groupsByWorktree', 'unifiedTabsByWorktree', 'activeGroupIdByWorktree'],
    (state) => {
      const active = state.groupsByWorktree[worktreeId]?.find(
        (group) => group.id === right
      )?.activeTabId
      return (
        !!active &&
        state.activeGroupIdByWorktree[worktreeId] === right &&
        isLooseTab({
          tabId: active,
          tabs: state.unifiedTabsByWorktree[worktreeId] ?? [],
          links,
          shared
        })
      )
    }
  )
}

/**
 * Layout seam for TabGroupSplitNodeTree. The screen shows one thing (screen-model.ts). A room on
 * screen draws as its split alone, over the whole work area; `path` is that split's place in the
 * real layout, so its divider saves to the right split. The person's own panes draw without the
 * room's. What is not drawn stays in main's layout (terminals and pages keep running). While the plain chat on the left has nothing to
 * show on the right, the split is drawn as the chat pane alone. Other rooms' own splits, and a
 * folded bottom pane, are left out.
 */
export function useChatRoomShownLayout(
  worktreeId: string,
  givenLayout: TabGroupLayoutNode
): { layout: TabGroupLayoutNode; path: string } {
  const folded = useFoldedChatSide(worktreeId)
  const room = useChatRoomView(worktreeId)
  // What the screen shows (screen-model.ts): the room alone, the person's panes alone, or both.
  const screen = useScreens((s) => s.screens[worktreeId])
  // Only before anything is saved does focus pick the side (screenFromFocus).
  const focused = useAppStoreKeyWhen(
    !screen,
    'activeGroupIdByWorktree',
    (groups) => groups[worktreeId],
    undefined
  )
  const sideOnly = useChatRooms((s) => (room ? (s.sideOnly[worktreeId] ?? null) : null))
  const onlyLeft = room?.left
  const onlyRight = room?.right
  const left = folded?.left
  const right = folded?.right
  // The screen treats the chat on the left as the room, plain chat or not (FOR-463).
  const side = useChatSideView(worktreeId)
  const roomLeft = side?.left
  const roomRight = side?.right
  const roomChat = side?.chat
  // Forca fork: a room chat folded into the floating tab chat leaves its pane out.
  const floating = useTabChat((s) => (room ? s.floating[room.chat] === true : false))
  const floatLeft = floating ? room?.left : undefined
  const floatRight = floating ? room?.right : undefined
  // Forca fork: the chat on screen draws only its own splits (and not its folded bottom pane);
  // the others stay in main's layout, their terminals and pages running.
  const hidden = useRoomHiddenPanes(worktreeId, side, givenLayout)
  const layout = useMemo(
    () => (hidden.size > 0 ? (pruneLayout(givenLayout, hidden) ?? givenLayout) : givenLayout),
    [hidden, givenLayout]
  )
  // Forca fork: an outside split on screen (simple-screens.md, step 6) and its own things' panes.
  const split = useScreenSplit(worktreeId, screen?.kind === 'split' ? screen.id : null)
  const splitTabPanes = useSplitTabPanes(worktreeId, split)
  return useMemo(() => {
    const roomPanes =
      roomLeft && roomRight && roomChat
        ? { left: roomLeft, right: roomRight, chat: roomChat }
        : null
    if (split) {
      const cards = splitCardsFor({
        layout,
        givenLayout,
        room: roomPanes,
        split,
        groupOfTab: (tabId) => splitTabPanes.get(tabId),
        roomSide: floatLeft ? 'view' : sideOnly
      })
      if (cards) {
        return cards
      }
    }
    const shown = (): { layout: TabGroupLayoutNode; path: string } => {
      const panes = screenPanesFrom(givenLayout, roomPanes)
      const current = screen ?? screenFromFocus(panes, focused)
      const drawing = screenDrawing(current, panes)
      const alone = drawing === 'room' && roomPanes ? roomAloneLayout(layout, roomPanes) : null
      if (alone) {
        // A plain chat with nothing on its right draws its chat pane alone.
        return left && right
          ? { ...alone, layout: foldRoomSplit(alone.layout, { left, right }) }
          : alone
      }
      if (drawing === 'own') {
        // The person's own panes alone, or the ones the screen names (a thing shown alone); the
        // others stay in main's layout, running.
        const own = ownPanesShown(current, panes)
        const out = own ? panes.allPanes.filter((id) => !own.includes(id)) : panes.roomPanes
        return { layout: pruneLayout(layout, new Set(out)) ?? layout, path: '' }
      }
      return { layout: left && right ? foldRoomSplit(layout, { left, right }) : layout, path: '' }
    }
    const result = shown()
    // fleet/plans/room-tree.md step 4: the room shows only its chat, or only its view.
    if (sideOnly && onlyLeft && onlyRight) {
      const panes = { left: onlyLeft, right: onlyRight }
      return {
        ...result,
        layout:
          sideOnly === 'chat'
            ? foldRoomSplit(result.layout, panes)
            : dropRoomChatPane(result.layout, panes)
      }
    }
    return floatLeft && floatRight
      ? {
          ...result,
          layout: dropRoomChatPane(result.layout, { left: floatLeft, right: floatRight })
        }
      : result
  }, [
    layout,
    givenLayout,
    screen,
    focused,
    left,
    right,
    roomLeft,
    roomRight,
    roomChat,
    floatLeft,
    floatRight,
    sideOnly,
    onlyLeft,
    onlyRight,
    split,
    splitTabPanes
  ])
}
