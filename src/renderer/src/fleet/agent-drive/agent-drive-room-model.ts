import type { ChatKey, TabOwnerLink } from '../chat-rooms/tab-owner-model'

// Forca fork: the room rule's decisions, kept pure for tests (fleet/plans/agent-driven-tabs.md).

export type RoomClaim =
  /** The page is already the chat's, or can't join its room. */
  | 'none'
  /** The page joins the chat's room. */
  | 'join'

/**
 * Whether a page an agent drives should join that chat's room. A page in another workspace stays
 * where it is: a room only shows its own workspace's tabs.
 */
export function roomClaim(args: {
  owner: TabOwnerLink | null
  /** A page shared with every room stays shared when an agent drives it. */
  shared: boolean
  chat: ChatKey
  pageWorktreeId: string
  chatWorktreeId: string | null
}): RoomClaim {
  if (args.shared || args.chatWorktreeId !== args.pageWorktreeId) {
    return 'none'
  }
  return args.owner?.chat === args.chat ? 'none' : 'join'
}

/**
 * Lay the room out now when the person would otherwise lose sight of the page: they are looking
 * at it, or at the chat's room. Otherwise the room lays itself out when they open the chat.
 */
export function arrangeNow(args: { pageOnScreen: boolean; roomOnScreen: boolean }): boolean {
  return args.pageOnScreen || args.roomOnScreen
}
