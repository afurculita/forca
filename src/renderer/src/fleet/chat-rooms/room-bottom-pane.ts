import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { setGroupRatioThroughLayoutOwner } from '@/runtime/workspace-layout/commands/tab-group-layout-owner-commands'
import { openNewTerminalTabInWorkspace } from '@/store/terminals/tabs/creation/terminal-active-workspace-creation'
import { focusSplitContent } from '../splits/split-actions'
import { leafPath } from '../splits/split-geometry'
import { currentChatRoomView } from './chat-room-actions'
import type { ChatRoomView } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { roomPartsNow, sayRoomPartBlocked } from './room-parts'
import { canAddRoomPart } from './room-parts-model'
import { lowerRightPanes, roomBottomPaneState, type RoomBottomPaneState } from './room-right-panes'
import { isChatKey, workspaceOwners } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'

// Forca fork (fleet/plans/rooms-simplify.md, step 7): the bottom pane is a normal part. "Add
// bottom pane" (the room's ⋯ menu, ⌘J) makes a part below with a terminal in it; after that ⌘J
// hides or shows the room's lower parts, for this room only.

/** How much of the right side the pane above a new bottom pane keeps. */
const BOTTOM_PANE_TOP_RATIO = 0.7

/** The bottom pane state of the room on screen (`view`), from the frame and its saved entry. */
function bottomStateOf(view: ChatRoomView): RoomBottomPaneState {
  const state = useAppStore.getState()
  return roomBottomPaneState({
    layout: state.layoutByWorktree[view.worktreeId],
    view,
    tabs: state.unifiedTabsByWorktree[view.worktreeId] ?? [],
    owners: workspaceOwners(useChatTabOwners.getState().byWorkspace, view.worktreeId),
    lowerHidden: useChatRooms.getState().rooms[view.chat]?.lowerHidden === true
  })
}

/** The room's bottom pane state, for its ⋯ menu item. */
export function useRoomBottomPaneState(view: ChatRoomView): RoomBottomPaneState {
  const lowerHidden = useChatRooms((s) => s.rooms[view.chat]?.lowerHidden === true)
  const owners = useChatTabOwners((s) => workspaceOwners(s.byWorkspace, view.worktreeId))
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[view.worktreeId])
  return useAppStoreKey('layoutByWorktree', (layouts) =>
    roomBottomPaneState({
      layout: layouts[view.worktreeId],
      view,
      tabs: tabs ?? [],
      owners,
      lowerHidden
    })
  )
}

/** "Add bottom pane": splits the room's right pane down, with a terminal in the new part. */
function addRoomBottomPane(view: ChatRoomView): void {
  const { worktreeId } = view
  // A room has at most three parts.
  const room = roomPartsNow(useAppStore.getState(), worktreeId)
  if (room && !canAddRoomPart(room.parts)) {
    sayRoomPartBlocked('full')
    return
  }
  const groupId = useAppStore
    .getState()
    .createEmptySplitGroup(worktreeId, view.right, 'down', { activate: false })
  if (!groupId) {
    return
  }
  const path = leafPath(
    useAppStore.getState().layoutByWorktree[worktreeId] ?? { type: 'leaf', groupId: view.right },
    groupId
  )
  if (path !== null) {
    // The split the new pane ends: its parent in the layout.
    setGroupRatioThroughLayoutOwner(
      worktreeId,
      path.split('.').slice(0, -1).join('.'),
      BOTTOM_PANE_TOP_RATIO
    )
  }
  useChatRooms.getState().setLowerHidden(view.chat, false)
  void openNewTerminalTabInWorkspace(useAppStore.getState, worktreeId, groupId).then(() =>
    focusSplitContent(worktreeId, groupId)
  )
}

/**
 * The room's bottom pane on or off: adds one when the room draws no lower part, else hides or
 * shows its lower parts. ⌘J and the room's ⋯ menu. False outside a room, so the key does its usual
 * thing there.
 */
export function toggleRoomBottomPaneIn(worktreeId: string): boolean {
  const view = currentChatRoomView(worktreeId)
  if (!view) {
    return false
  }
  const status = bottomStateOf(view)
  if (status === 'none') {
    addRoomBottomPane(view)
    return true
  }
  const rooms = useChatRooms.getState()
  rooms.setLowerHidden(view.chat, status === 'shown')
  const state = useAppStore.getState()
  const lower = lowerRightPanes(state.layoutByWorktree[worktreeId], view)
  const focused = state.activeGroupIdByWorktree[worktreeId]
  if (status === 'folded') {
    const first = lower[0]
    if (first) {
      state.focusGroup(worktreeId, first)
      focusSplitContent(worktreeId, first)
    }
  } else if (focused && lower.includes(focused)) {
    state.focusGroup(worktreeId, view.right)
    focusSplitContent(worktreeId, view.right)
  }
  return true
}

/** ⌘J: the bottom pane of the room in the workspace on screen. */
export function toggleRoomBottomPane(): boolean {
  const worktreeId = useAppStore.getState().activeWorktreeId
  return worktreeId ? toggleRoomBottomPaneIn(worktreeId) : false
}

/** Keys of the stores parts and shared tabs had before step 7; read once, then dropped. */
const OLD_BOTTOM_KEY = 'forca.chatRooms.bottomPane.v2'
const OLD_OWN_PANES_KEY = 'forca.chatRooms.roomPanes.v1'

/**
 * Reads the old per-room bottom pane store once: a room whose bottom pane was folded keeps its
 * lower parts hidden. Then the old bottom pane and own-panes keys go.
 */
export function dropOldRoomPartKeys(storage: Storage | undefined = globalThis.localStorage): void {
  const raw = storage?.getItem(OLD_BOTTOM_KEY)
  if (raw) {
    try {
      const byRoom: unknown = JSON.parse(raw)
      for (const [chat, entry] of Object.entries(
        byRoom && typeof byRoom === 'object' ? byRoom : {}
      )) {
        const folded = !!entry && typeof entry === 'object' && Reflect.get(entry, 'folded') === true
        if (folded && isChatKey(chat) && useChatRooms.getState().rooms[chat]) {
          useChatRooms.getState().setLowerHidden(chat, true)
        }
      }
    } catch {
      // A broken old value is just dropped.
    }
  }
  storage?.removeItem(OLD_BOTTOM_KEY)
  storage?.removeItem(OLD_OWN_PANES_KEY)
}
