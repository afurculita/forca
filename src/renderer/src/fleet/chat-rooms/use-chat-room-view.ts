import { useMemo } from 'react'
import { useAppStoreFields, useAppStoreKey, useAppStoreKeyWhen } from '@/store/use-app-store-keys'
import type { TabGroupWorktreeSnapshot } from '@/components/tab-group/workspace-model/useTabGroupItemProjections'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  findRoomSplit,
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
import { roomRightPanes } from './room-right-panes'
import { useRoomHiddenPanes } from './use-room-hidden-panes'
import { useShallow } from '@/store/shallow'
import { isChatKey, workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { dropRoomChatPane } from '../tab-chat/room-float-model'
import { useStartBox } from '../start-box/start-box-store'
import { useRoomRootSide } from './use-room-root'
import { useStrayEmptyPanes } from '../splits/use-stray-empty-panes'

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
 * How many tabs the chat on the left shows across every part of its right side. Not just the right
 * pane: a room whose only tab sits in a second part must not fold its side.
 */
function useChatSideShownCount(worktreeId: string, view: ChatSideView | null): number {
  const parts = useRoomRightPanes(worktreeId, view)
  const links = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).links)
  const shared = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, worktreeId).shared)
  return useAppStoreFields(['groupsByWorktree'], (state) => {
    if (!view) {
      return 0
    }
    const groups = state.groupsByWorktree[worktreeId] ?? []
    return parts.reduce(
      (count, id) =>
        count +
        chatSideTabIds({
          order: groups.find((group) => group.id === id)?.tabOrder ?? [],
          links,
          shared,
          chat: view.chat
        }).length,
      0
    )
  })
}

/**
 * Strip seam: each right-side room pane's strip shows only the tabs of the chat on the left, room or
 * plain chat, plus shared tabs (each with a small ⧉ mark, room-tabs.css). Other chats' tabs, and
 * pages no chat owns, stay in the pane (so pages keep their webviews) but are left out.
 */
export function useChatRoomStripTabs(
  worktreeId: string,
  groupId: string,
  state: TabGroupWorktreeSnapshot
): TabGroupWorktreeSnapshot {
  const view = useChatSideView(worktreeId)
  const isRight = useRoomRightPanes(worktreeId, view).includes(groupId)
  const shown = useChatSideTabIds(worktreeId, isRight ? view : null, groupId)
  return useMemo(() => {
    if (!isRight) {
      return state
    }
    const keep = new Set(shown)
    return {
      ...state,
      groupTabs: state.groupTabs.filter((tab) => keep.has(tab.id)),
      groups: state.groups.map((group) =>
        // `shown` is the pane's order with shared tabs first, as the sidebar lists them.
        group.id === groupId ? { ...group, tabOrder: shown } : group
      )
    }
  }, [groupId, isRight, shown, state])
}

/**
 * Strip seam, for file tabs: upstream lists them from its own selector, not from the snapshot
 * useChatRoomStripTabs filters, so another chat's file would show in this room's strip. A click
 * there does nothing, since the room's side switches straight back to its own tab
 * (chat-room-watch.ts). Keeps only the files among `groupTabs`, the filtered snapshot's tabs.
 */
export function useChatRoomStripFiles<T extends { tabId?: string; id: string }>(
  files: T[],
  groupTabs: TabGroupWorktreeSnapshot['groupTabs']
): T[] {
  return useMemo(() => {
    const keep = new Set(groupTabs.map((tab) => tab.id))
    const shown = files.filter((file) => keep.has(file.tabId ?? file.id))
    return shown.length === files.length ? files : shown
  }, [files, groupTabs])
}

/**
 * The chat on the left whose side is folded: its right side shows nothing for it, so only the chat
 * draws. A room with no tabs yet folds too; its header "+" opens its first one. Else null. Not
 * while the sidebar Start box aims at that side: its menu lives in the side's tab row, and the
 * side shows where the new tab lands.
 */
export function useFoldedChatSide(worktreeId: string): ChatSideView | null {
  const view = useChatSideView(worktreeId)
  const shownCount = useChatSideShownCount(worktreeId, view)
  const boxAimsHere = useStartBox((state) => !!view && state.groupId === view.right)
  // A page room's parent keeps its side open (use-room-root.ts).
  const rootSide = useRoomRootSide(worktreeId, view?.room ? view : null)
  return view && shownCount === 0 && !boxAimsHere && !rootSide ? view : null
}

/**
 * Layout seam for TabGroupSplitNodeTree. The screen shows one thing (screen-model.ts). A room on
 * screen draws as its split alone, over the whole work area; `path` is that split's place in the
 * real layout, so its divider saves to the right split. The person's own panes draw without the
 * room's. What is not drawn stays in main's layout (terminals and pages keep running). While the chat
 * on the left (a room or a plain chat) has nothing to show on the right, the split is drawn as the
 * chat pane alone. Parts with nothing for the room on
 * screen, and lower parts ⌘J hid, are left out (pruneLayout keeps each divider's real path).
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
  // The room's tabs hidden (⌘\): only its chat shows.
  const tabsHidden = useChatRooms((s) => (room ? s.rooms[room.chat]?.tabsHidden === true : false))
  const onlyLeft = room?.left
  const onlyRight = room?.right
  const left = folded?.left
  const right = folded?.right
  // The screen treats the chat on the left as the room, plain chat or not (FOR-463).
  const side = useChatSideView(worktreeId)
  // Forca fork: a page room (rooms-simplify.md step 6b) draws its parent's pane on the left, and
  // leaves out its right pane while that has nothing of the room's, or every part while its tabs
  // are hidden. Its chat always floats over the parent.
  const rootSide = useRoomRootSide(worktreeId, room)
  const roomLeft = side?.left
  // With the right pane left out, the room's split is found by the parent's pane.
  const roomRight =
    rootSide && side && rootSide.hide.includes(side.right) ? rootSide.pane : side?.right
  const roomChat = side?.chat
  // Forca fork: a room chat folded into the floating tab chat leaves its pane out.
  const saved = useChatRooms((s) => (room ? s.rooms[room.chat]?.floating === true : false))
  const floating = saved || rootSide !== null
  const floatLeft = floating ? room?.left : undefined
  const floatRight = floating ? roomRight : undefined
  // Forca fork: the chat on screen draws only the parts that hold its tabs (rooms-simplify.md
  // step 7); the others stay in main's layout, their terminals and pages running.
  const shownHidden = useRoomHiddenPanes(worktreeId, side, givenLayout)
  // Empty panes the person did not open with Split are not drawn either.
  const strayEmpty = useStrayEmptyPanes(worktreeId, [side?.left, side?.right, rootSide?.pane])
  // A chat side with nothing to show folds only beside its chat; elsewhere its pane is left out.
  const unfoldable = useMemo(
    () => (left && right && !findRoomSplit(givenLayout, { left, right }) ? right : null),
    [givenLayout, left, right]
  )
  const hidden = useMemo(() => {
    const extra = [...(rootSide?.hide ?? []), ...strayEmpty, ...(unfoldable ? [unfoldable] : [])]
    return extra.length > 0 ? new Set([...shownHidden, ...extra]) : shownHidden
  }, [rootSide, shownHidden, strayEmpty, unfoldable])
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
        roomSide: floatLeft ? 'view' : tabsHidden || (onlyLeft && left) ? 'chat' : null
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
        // A chat with nothing on its right draws its chat pane alone.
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
    if (tabsHidden && onlyLeft && onlyRight && !rootSide) {
      return {
        ...result,
        layout: foldRoomSplit(result.layout, { left: onlyLeft, right: onlyRight })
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
    tabsHidden,
    onlyLeft,
    onlyRight,
    rootSide,
    split,
    splitTabPanes
  ])
}
