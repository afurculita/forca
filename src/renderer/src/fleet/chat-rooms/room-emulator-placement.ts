// Forca fork: the mobile emulator opens inside the room on screen. Upstream opens it in a new split
// to the right of the focused pane, which in a room lands outside the room's right side. Called from
// upstream's ensure-simulator-tab.ts (fleet/SEAMS.md) and from room-emulator.ts.
import { useAppStore } from '@/store/index'
import { chatRoomView } from './chat-room-model'
import { useChatRooms } from './chat-room-store'
import { roomRightPanes } from './room-right-panes'
import type { ChatKey } from './tab-owner-model'

/**
 * The pane a new emulator opens in when it is asked for from inside the room on screen (`from` is
 * the room's chat pane or a part of its right side): `from` when it is a right-side part, else the
 * focused right-side part, else the room's main right pane. Null when no room is on screen or the
 * ask comes from a pane outside the room, which keeps upstream's placement.
 */
export function roomEmulatorPane(worktreeId: string, from: string): string | null {
  const state = useAppStore.getState()
  const view = chatRoomView(state, useChatRooms.getState(), worktreeId)
  if (!view) {
    return null
  }
  return pickRoomEmulatorPane({
    rightPanes: roomRightPanes(state.layoutByWorktree[worktreeId], view),
    left: view.left,
    right: view.right,
    from,
    focused: state.activeGroupIdByWorktree[worktreeId] ?? null
  })
}

/** The rule behind roomEmulatorPane, apart from the stores. */
export function pickRoomEmulatorPane(input: {
  rightPanes: readonly string[]
  left: string
  right: string
  from: string
  focused: string | null
}): string | null {
  const { rightPanes, left, right, from, focused } = input
  if (rightPanes.includes(from)) {
    return from
  }
  if (from !== left) {
    return null
  }
  return focused && rightPanes.includes(focused) ? focused : right
}

/**
 * Where an emulator that is already open is shown (rooms-simplify.md rule 3): where it lives, never
 * taken. `home`: the room that owns it, or the asked room for a shared one; null when it lives
 * outside any room (shown where it is). `offerMove`: asked from a room it does not live in.
 */
export function emulatorHome(input: {
  owner: ChatKey | null
  ownerIsRoom: boolean
  shared: boolean
  asked: ChatKey | null
}): { home: ChatKey | null; offerMove: boolean } {
  const { owner, ownerIsRoom, shared, asked } = input
  return {
    home: shared ? asked : ownerIsRoom ? owner : null,
    offerMove: asked !== null && !shared && owner !== asked
  }
}
