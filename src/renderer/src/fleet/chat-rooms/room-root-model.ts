import type {
  Tab,
  TabGroup,
  TabGroupLayoutNode
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { ChatRoomEntry, ChatRoomPanes } from './chat-room-model'
import { isRootPane } from './room-root-panes'
import { roomRightPanes } from './room-right-panes'
import type { ChatKey, TabOwnerLink } from './tab-owner-model'

// Forca fork (fleet/plans/rooms-simplify.md, step 6b): a room started from a page, file or
// terminal has that view as its parent, and the parent really sits on the left. The chat keeps its
// place in the workspace's left room pane, out of the drawn layout: it floats over the parent. The
// parent draws in the root pane, the first part of the room's right side, so the screen reads
// "parent left, tabs right". The root pane holds only rooms' parents; each room shows its own.

/**
 * A room's parent when it is a page, file or terminal: its saved root, while the room is on, its
 * chat owns the root, and the root is open. Null for a room whose parent is its chat.
 */
export function validRoomRoot(input: {
  data: { rooms: Readonly<Partial<Record<ChatKey, Pick<ChatRoomEntry, 'on' | 'rootTabId'>>>> }
  chat: ChatKey
  links: Readonly<Record<string, Pick<TabOwnerLink, 'chat'>>>
  tabs: readonly Pick<Tab, 'id'>[]
}): string | null {
  const { data, chat, links, tabs } = input
  const entry = data.rooms[chat]
  const root = entry?.on === true ? entry.rootTabId : undefined
  return root && links[root]?.chat === chat && tabs.some((tab) => tab.id === root) ? root : null
}

/**
 * The pane that draws a room's parent on the left: the part of its right side that holds the
 * root, never the right pane itself (new tabs land there). Null while the root sits elsewhere.
 */
export function roomRootPane(
  layout: TabGroupLayoutNode | undefined,
  panes: ChatRoomPanes,
  rootGroupId: string | undefined
): string | null {
  return rootGroupId &&
    rootGroupId !== panes.right &&
    roomRightPanes(layout, panes).includes(rootGroupId)
    ? rootGroupId
    : null
}

/**
 * How a room's parent gets to its root pane:
 * - `stay`: it is in one already;
 * - `move`: into the root pane the workspace has;
 * - `repoint`: the right pane holds only parents (this one alone, or the right pane closed and a
 *   root pane took its place), so it becomes the root pane and a new right pane is made beside it
 *   (moving the parent out would close the right pane: main closes a pane a move empties);
 * - `split`: a new root pane is made left of the right side's first part, and it moves there.
 */
export type RootPlacement =
  | { kind: 'stay' }
  | { kind: 'move'; to: string }
  | { kind: 'repoint' }
  | { kind: 'split'; beside: string }

export function rootPlacement(input: {
  layout: TabGroupLayoutNode | undefined
  panes: ChatRoomPanes
  groups: readonly Pick<TabGroup, 'id' | 'tabOrder'>[]
  root: Pick<Tab, 'id' | 'groupId'>
  roots: ReadonlySet<string>
}): RootPlacement {
  const { layout, panes, groups, root, roots } = input
  const rightSide = roomRightPanes(layout, panes)
  const group = (id: string) => groups.find((entry) => entry.id === id)
  if (isRootPane(group(panes.right), roots)) {
    return { kind: 'repoint' }
  }
  if (root.groupId !== panes.right && rightSide.includes(root.groupId)) {
    if (isRootPane(group(root.groupId), roots)) {
      return { kind: 'stay' }
    }
  }
  const existing = rightSide.find((id) => id !== panes.right && isRootPane(group(id), roots))
  if (existing && existing !== root.groupId) {
    return { kind: 'move', to: existing }
  }
  return { kind: 'split', beside: rightSide[0] ?? panes.right }
}
