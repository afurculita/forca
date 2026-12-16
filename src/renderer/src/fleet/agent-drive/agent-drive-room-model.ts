import type { ChatKey, TabOwnerLink } from '../chat-rooms/tab-owner-model'

// Forca fork: the room rule's decisions, kept pure for tests (fleet/plans/agent-driven-tabs.md).

export type RoomClaim =
  /** The page already sits in the chat's room, or can't join it. */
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
  /** The chat is a room already. A page the chat owns still makes a plain chat a room. */
  roomOn: boolean
  pageWorktreeId: string
  chatWorktreeId: string | null
}): RoomClaim {
  if (args.shared || args.chatWorktreeId !== args.pageWorktreeId) {
    return 'none'
  }
  return args.owner?.chat === args.chat && args.roomOn ? 'none' : 'join'
}

/**
 * Lay the room out now when the person would see the change: they are looking at the page, or at
 * the chat (as a room or not). Otherwise the room lays itself out when they open the chat.
 */
export function arrangeNow(args: { pageOnScreen: boolean; chatOnScreen: boolean }): boolean {
  return args.pageOnScreen || args.chatOnScreen
}
