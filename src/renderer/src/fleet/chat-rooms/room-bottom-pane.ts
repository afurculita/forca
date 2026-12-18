import { useAppStore } from '@/store/index'
import { setGroupRatioThroughLayoutOwner } from '@/runtime/workspace-layout/commands/tab-group-layout-owner-commands'
import { openNewTerminalTabInWorkspace } from '@/store/terminals/tabs/creation/terminal-active-workspace-creation'
import { focusSplitContent } from '../splits/split-actions'
import { leafPath } from '../splits/split-geometry'
import { currentChatRoomView } from './chat-room-actions'
import type { ChatRoomView } from './chat-room-model'
import { useRoomBottomPane } from './room-bottom-pane-store'
import { roomPartsNow } from './room-parts'
import { canAddRoomPart } from './room-parts-model'
import { roomBottomPaneState } from './room-right-panes'

/** How much of the right side the pane above a new bottom pane keeps. */
const BOTTOM_PANE_TOP_RATIO = 0.7

/**
 * Splits the room's right pane down for a bottom pane, the top keeping most of the height. The
 * new pane's id, or null (also when the room has three parts already). It is an ordinary
 * right-side pane: filtered to the room, with its own shared section, and (made while this room is
 * on screen) one of its own splits.
 */
export function makeRoomBottomSplit(
  view: ChatRoomView,
  ratio = BOTTOM_PANE_TOP_RATIO
): string | null {
  const { worktreeId } = view
  // A room has at most three parts.
  const room = roomPartsNow(useAppStore.getState(), worktreeId)
  if (room && !canAddRoomPart(room.parts)) {
    return null
  }
  const groupId = useAppStore
    .getState()
    .createEmptySplitGroup(worktreeId, view.right, 'down', { activate: false })
  if (!groupId) {
    return null
  }
  const path = leafPath(
    useAppStore.getState().layoutByWorktree[worktreeId] ?? { type: 'leaf', groupId: view.right },
    groupId
  )
  if (path !== null) {
    // The split the new pane ends: its parent in the layout.
    setGroupRatioThroughLayoutOwner(worktreeId, path.split('.').slice(0, -1).join('.'), ratio)
  }
  return groupId
}

/** Forca fork: "Add bottom pane" in a room: the split, with a terminal in it. */
function addRoomBottomPane(view: ChatRoomView): void {
  const groupId = makeRoomBottomSplit(view)
  if (!groupId) {
    return
  }
  const { worktreeId } = view
  useRoomBottomPane.getState().set(view.chat, { groupId })
  void openNewTerminalTabInWorkspace(useAppStore.getState, worktreeId, groupId).then(() =>
    focusSplitContent(worktreeId, groupId)
  )
}

/**
 * The room's bottom pane on or off: adds one when there is none, else folds or unfolds it. ⌘J
 * and the room's ⋯ menu. False outside a room, so the key does its usual thing there.
 */
export function toggleRoomBottomPaneIn(worktreeId: string): boolean {
  const view = currentChatRoomView(worktreeId)
  if (!view) {
    return false
  }
  const state = useAppStore.getState()
  const layout = state.layoutByWorktree[worktreeId]
  const store = useRoomBottomPane.getState()
  const status = roomBottomPaneState(layout, view, store.byRoom[view.chat])
  const entry = store.byRoom[view.chat]
  const groupId = entry?.groupId
  if (status === 'none' || !entry || !groupId || !layout) {
    addRoomBottomPane(view)
    return true
  }
  if (status === 'folded') {
    const { folded: _was, ...shown } = entry
    store.set(view.chat, shown)
    state.focusGroup(worktreeId, groupId)
    focusSplitContent(worktreeId, groupId)
    return true
  }
  store.set(view.chat, { ...entry, folded: true })
  if (state.activeGroupIdByWorktree[worktreeId] === groupId) {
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
