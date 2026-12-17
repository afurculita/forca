import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import { paneTabKindOf, paneTakesKind } from '../pane-tab-kinds/pane-tab-kinds'
import { moveTabsToGroup, showChatRoomSide } from './chat-room-actions'
import { chatSideView, type ChatSideView } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { useRoomOwnPanes } from './room-own-panes-store'
import { leafPath, nodeAtPath } from '../splits/split-geometry'
import { makeRoomBottomSplit } from './room-bottom-pane'
import { useRoomBottomPane } from './room-bottom-pane-store'
import {
  liveBottomPane,
  livingChatKeys,
  roomHiddenPaneIds,
  roomRightPanes
} from './room-right-panes'
import { roomTabMoves } from './room-tab-homes-model'
import { workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

/** The right-side panes the chat on screen leaves out (other rooms' own splits). */
function roomHiddenPanes(state: AppState, view: ChatSideView): string[] {
  return roomHiddenPaneIds({
    layout: state.layoutByWorktree[view.worktreeId],
    view,
    byRoom: useRoomOwnPanes.getState().byRoom,
    living: livingChatKeys(state.unifiedTabsByWorktree[view.worktreeId] ?? []),
    // A folded bottom pane keeps its shared tabs: the person folded it on purpose.
    bottom: undefined
  })
}

/** A room's bottom pane its shared tabs are leaving may close; its size is kept for remaking it. */
function rememberBottomRatios(
  state: AppState,
  worktreeId: string,
  leaving: readonly (string | null)[]
): void {
  const layout = state.layoutByWorktree[worktreeId]
  if (!layout) {
    return
  }
  const store = useRoomBottomPane.getState()
  for (const [chat, entry] of Object.entries(store.byRoom)) {
    const path = leaving.includes(entry.groupId) ? leafPath(layout, entry.groupId) : null
    const parent = path ? nodeAtPath(layout, path.split('.').slice(0, -1).join('.')) : null
    if (parent?.type === 'split' && parent.ratio !== undefined) {
      store.set(chat, { ...entry, ratio: parent.ratio })
    }
  }
}

/**
 * A pane closes once its last tab moves out (main keeps no empty panes), so a bottom pane that held
 * only shared tabs is gone after they visit another room. When its room comes back, the pane is
 * made again in the same place and the tabs' home points at it.
 */
function remakeBottomHome(worktreeId: string, view: ChatSideView): void {
  const state = useAppStore.getState()
  const bottom = useRoomBottomPane.getState().byRoom[view.chat]
  const layout = state.layoutByWorktree[worktreeId]
  if (!view.room || !bottom || liveBottomPane(layout, view, bottom.groupId)) {
    return
  }
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const waiting = Object.entries(owners.shared)
    .filter(([, entry]) => entry.home === bottom.groupId)
    .map(([tabId]) => tabId)
  if (waiting.length === 0) {
    return
  }
  const groupId = makeRoomBottomSplit(view, bottom.ratio)
  if (!groupId) {
    return
  }
  useRoomBottomPane.getState().set(view.chat, { ...bottom, groupId })
  useChatTabOwners
    .getState()
    .setSharedHomes(worktreeId, Object.fromEntries(waiting.map((tabId) => [tabId, groupId])))
}

/**
 * Forca fork (fleet/plans/shared-tabs.md, step 7): when a chat comes on screen, shared tabs in panes
 * it leaves out come to its main right pane, and go back to their own pane when it shows again.
 */
export function settleRoomTabs(worktreeId: string): void {
  const view = chatSideView(useAppStore.getState(), useChatRooms.getState(), worktreeId)
  if (!view) {
    return
  }
  remakeBottomHome(worktreeId, view)
  const state = useAppStore.getState()
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const groups = state.groupsByWorktree[worktreeId] ?? []
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  const { moves, homes } = roomTabMoves({
    tabs: tabs.map((tab) => ({
      id: tab.id,
      groupId: tab.groupId,
      chat: paneTabKindOf(tab.contentType, tab.viewMode) === 'chat'
    })),
    shared: owners.shared,
    links: owners.links,
    chat: view.chat,
    mainRight: view.right,
    rightPanes: roomRightPanes(state.layoutByWorktree[worktreeId], view),
    hidden: new Set(roomHiddenPanes(state, view)),
    room: view.room
  })
  if (Object.keys(homes).length > 0) {
    useChatTabOwners.getState().setSharedHomes(worktreeId, homes)
    rememberBottomRatios(state, worktreeId, Object.values(homes))
  }
  // A kind the pane refuses stays where it is.
  const allowed = moves.filter((move) => {
    const tab = tabs.find((entry) => entry.id === move.tabId)
    return tab && paneTakesKind(groups, move.groupId, paneTabKindOf(tab.contentType, tab.viewMode))
  })
  if (allowed.length > 0) {
    // Own tabs gathered into the room: its side is picked again, so its last-used page can show.
    const gathered = allowed.some((move) => !Object.hasOwn(owners.shared, move.tabId))
    moveTabsToGroup(worktreeId, allowed, () => {
      if (gathered) {
        showChatRoomSide(worktreeId)
      }
    })
  }
}
