// Forca fork (fleet/plans/launcher-sidebar.md, step 3): where a tab started from the Start box
// lands. Pure, so the rules are tested without the stores.
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { ChatKey, TabOwnerLink } from '../chat-rooms/tab-owner-model'
import { canHaveChatOwner, chatKeyForTab } from '../chat-rooms/tab-owner-resolve'

/** How long after a pick in the menu a new tab still counts as started from it. */
export const START_BOX_PLACEMENT_MS = 8000

/** ⇧Enter: the new tab opens behind the view on screen, which stays shown in its pane. */
export type StartBoxBackground = { groupId: string; tabId: string }

export type StartBoxPlacement =
  | { worktreeId: string; mode: 'new-room'; at: number; background?: StartBoxBackground }
  | {
      worktreeId: string
      mode: 'under'
      parentTabId: string
      at: number
      background?: StartBoxBackground
    }

export type StartBoxPlacementResult =
  /** Nobody owns it: a view in a new room, or an agent chat, which is a room of its own. */
  | { kind: 'own-room' }
  /** Into a chat's room, under `from` (null: right under the chat). */
  | { kind: 'link'; chat: ChatKey; from: string | null }
  /** Under a view no chat owns. */
  | { kind: 'loose'; parent: string }
  /** No rule applies: the room watcher places it as before. */
  | { kind: 'default' }

export function livePlacement(
  placement: StartBoxPlacement | null,
  worktreeId: string,
  now: number
): StartBoxPlacement | null {
  return placement &&
    placement.worktreeId === worktreeId &&
    now - placement.at < START_BOX_PLACEMENT_MS
    ? placement
    : null
}

type TabFields = Pick<Tab, 'id' | 'entityId' | 'contentType'>

export function placeStartBoxTab({
  placement,
  tab,
  parentTab,
  links,
  parentShared
}: {
  placement: StartBoxPlacement
  tab: TabFields
  /** The view to open under, if it is still open. */
  parentTab: TabFields | undefined
  links: Readonly<Record<string, TabOwnerLink>>
  parentShared: boolean
}): StartBoxPlacementResult {
  if (!canHaveChatOwner(tab) || placement.mode === 'new-room') {
    return { kind: 'own-room' }
  }
  if (!parentTab || parentTab.id === tab.id || parentShared) {
    return { kind: 'default' }
  }
  const link = links[parentTab.id]
  if (link) {
    return { kind: 'link', chat: link.chat, from: parentTab.id }
  }
  const parentChat = chatKeyForTab(parentTab)
  // A chat is a room's root; a terminal counts as one only once it owns views.
  const isRoomChat =
    parentChat !== null &&
    (parentTab.contentType === 'agent-session' ||
      Object.values(links).some((entry) => entry.chat === parentChat))
  if (parentChat && isRoomChat) {
    return { kind: 'link', chat: parentChat, from: null }
  }
  return { kind: 'loose', parent: parentTab.id }
}

/**
 * The pane whose "+" menu the box opens, which is where the new tab goes: the picked row's pane,
 * else the focused one. A room's chat pane hands it to the room's right side.
 */
export function startBoxPane({
  focused,
  targetGroup,
  room
}: {
  focused: string | null
  targetGroup?: string
  room: { left: string; right: string } | null
}): string | null {
  const pane = targetGroup ?? focused
  return room && pane === room.left ? room.right : pane
}
