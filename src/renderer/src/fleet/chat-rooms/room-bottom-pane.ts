import { useAppStore } from '@/store/index'
import { setGroupRatioThroughLayoutOwner } from '@/runtime/workspace-layout/commands/tab-group-layout-owner-commands'
import { openNewTerminalTabInWorkspace } from '@/store/terminals/tabs/creation/terminal-active-workspace-creation'
import { focusSplitContent } from '../splits/split-actions'
import { leafPath } from '../splits/split-geometry'
import { currentChatRoomView } from './chat-room-actions'
import type { ChatRoomView } from './chat-room-model'
import { useRoomBottomPane } from './room-bottom-pane-store'
import { foldBottomPane, roomBottomPaneState } from './room-right-panes'

/** How much of the right side the pane above a new bottom pane keeps. */
const BOTTOM_PANE_TOP_RATIO = 0.7

/**
 * Forca fork: "Add bottom pane" in a room. Splits the room's right pane down and opens a terminal
 * there. It is an ordinary right-side pane: filtered to the room, with its own shared section.
 */
function addRoomBottomPane(view: ChatRoomView): void {
  const { worktreeId } = view
  const groupId = useAppStore
    .getState()
    .createEmptySplitGroup(worktreeId, view.right, 'down', { activate: false })
  if (!groupId) {
    return
  }
  useRoomBottomPane.getState().set(worktreeId, { groupId })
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
  const status = roomBottomPaneState(layout, view, store.byWorkspace[worktreeId])
  const groupId = store.byWorkspace[worktreeId]?.groupId
  if (status === 'none' || !groupId || !layout) {
    addRoomBottomPane(view)
    return true
  }
  if (status === 'folded') {
    store.set(worktreeId, { groupId })
    state.focusGroup(worktreeId, groupId)
    focusSplitContent(worktreeId, groupId)
    return true
  }
  if (foldBottomPane(layout, groupId) === layout) {
    // Its top half was split too: folding would move the other dividers. Leave it shown.
    return true
  }
  store.set(worktreeId, { groupId, folded: true })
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
