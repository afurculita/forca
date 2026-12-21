import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { useChatRooms } from './chat-room-store'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { findRoomSplit, layoutLeaves, type ChatRoomPanes } from './chat-room-model'
import { roomRootIds } from './room-root-panes'
import { roomRootPane, rootPlacement, validRoomRoot } from './room-root-model'
import { workspaceOwners, type ChatKey } from './tab-owner-model'
import { useChatTabOwners } from './tab-owner-store'
import { findTab, moveTabsToGroup } from './workspace-tabs'

// Forca fork (fleet/plans/rooms-simplify.md, step 6b): a page room's parent sits on the left, in
// its root pane (room-root-model.ts).

/** A page room's parent (room-root-model.ts), or null. */
export function roomRootOf(worktreeId: string, chat: ChatKey): string | null {
  return validRoomRoot({
    data: useChatRooms.getState(),
    chat,
    links: workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links,
    tabs: useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []
  })
}

/** The pane drawing a page room's parent on the left, or null (use-room-root.ts, outside React). */
export function roomRootPaneNow(
  worktreeId: string,
  view: ChatRoomPanes & { chat: ChatKey }
): string | null {
  const root = roomRootOf(worktreeId, view.chat)
  const state = useAppStore.getState()
  const groupId = root ? findTab(state, worktreeId, root)?.groupId : undefined
  return roomRootPane(state.layoutByWorktree[worktreeId], view, groupId)
}

/** Calls `then` once main's layout has a pane made a moment ago (or after a few seconds). */
function whenInLayout(
  worktreeId: string,
  there: (layout: TabGroupLayoutNode) => boolean,
  then: () => void
): void {
  const ready = (): boolean => {
    const layout = useAppStore.getState().layoutByWorktree[worktreeId]
    return layout !== undefined && there(layout)
  }
  if (ready()) {
    then()
    return
  }
  const finish = (): void => {
    stop()
    clearTimeout(timer)
    then()
  }
  const stop = subscribeAppStoreKeys(['layoutByWorktree'], () => {
    if (ready()) {
      finish()
    }
  })
  const timer = setTimeout(finish, 3_000)
}

/** Rooms whose parent is moving now: a second ask waits for nothing, so no second pane is made. */
const placing = new Set<string>()

/**
 * Puts a page room's parent in its root pane, on the left of the room's right side
 * (rooms-simplify.md step 6b), then calls `done` (at once when there is nothing to do).
 */
export function placeRoomRoot(worktreeId: string, chat: ChatKey, done: () => void): void {
  const key = `${worktreeId}\0${chat}`
  if (placing.has(key)) {
    done()
    return
  }
  placing.add(key)
  placeRootNow(worktreeId, chat, () => {
    placing.delete(key)
    done()
  })
}

function placeRootNow(worktreeId: string, chat: ChatKey, done: () => void): void {
  const state = useAppStore.getState()
  const panes = useChatRooms.getState().panes[worktreeId]
  const rootId = roomRootOf(worktreeId, chat)
  const root = rootId ? findTab(state, worktreeId, rootId) : undefined
  const place =
    panes && root
      ? rootPlacement({
          layout: state.layoutByWorktree[worktreeId],
          panes,
          groups: state.groupsByWorktree[worktreeId] ?? [],
          root,
          roots: roomRootIds(
            useChatRooms.getState(),
            workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links
          )
        })
      : null
  if (!panes || !root || !place || place.kind === 'stay') {
    done()
    return
  }
  if (place.kind === 'repoint') {
    // The right pane becomes the root pane; the room's tabs get a new right pane beside it. Then
    // the parent goes to it, if it is not there yet.
    const right = state.createEmptySplitGroup(worktreeId, panes.right, 'right', { activate: false })
    if (!right) {
      done()
      return
    }
    const next = { left: panes.left, right }
    useChatRooms.getState().setPanes(worktreeId, next)
    whenInLayout(
      worktreeId,
      (layout) => findRoomSplit(layout, next) !== null,
      () => placeRootNow(worktreeId, chat, done)
    )
    return
  }
  const move = (to: string): void =>
    moveTabsToGroup(worktreeId, [{ tabId: root.id, groupId: to }], done)
  if (place.kind === 'move') {
    move(place.to)
    return
  }
  const made = state.createEmptySplitGroup(worktreeId, place.beside, 'left', { activate: false })
  if (!made) {
    done()
    return
  }
  // Main takes a move into the new pane once its layout has it.
  whenInLayout(
    worktreeId,
    (layout) => layoutLeaves(layout).includes(made),
    () => move(made)
  )
}
