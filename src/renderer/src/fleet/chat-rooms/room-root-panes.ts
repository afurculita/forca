import type { TabGroup } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import type { ChatRoomData } from './chat-room-model'
import type { Placement, PlaceState } from './room-placement-model'
import { isChatKey, type ChatKey, type TabOwnerLink } from './tab-owner-model'

// Forca fork (fleet/plans/rooms-simplify.md, step 6b): a page room's parent draws in a root pane,
// a part on the left of the room's right side that holds rooms' parents only (room-root-model.ts).

/**
 * Every room's parent that is still its room's: the only tabs a root pane holds. A parent moved
 * out of its room, shared or given to another room no longer counts, so a link in it is not
 * steered into the rooms' panes.
 */
export function roomRootIds(
  data: Pick<ChatRoomData, 'rooms'>,
  links: Readonly<Record<string, Pick<TabOwnerLink, 'chat'>>>
): Set<string> {
  return new Set(
    Object.entries(data.rooms).flatMap(([chat, entry]) => {
      const root = entry?.on ? entry.rootTabId : undefined
      return root && links[root]?.chat === chat ? [root] : []
    })
  )
}

/**
 * The rooms whose chat just stopped owning its saved parent (moved out, shared, given to another
 * room or closed): their parent is forgotten, so it stops acting as one. Only a change counts, so
 * a parent whose link has not reached this window yet is kept.
 */
export function roomsWithLostRoot(
  data: Pick<ChatRoomData, 'rooms'>,
  ownedBefore: (chat: ChatKey, tabId: string) => boolean,
  ownsNow: (chat: ChatKey, tabId: string) => boolean
): ChatKey[] {
  return Object.entries(data.rooms).flatMap(([chat, entry]) => {
    const root = entry?.rootTabId
    return root && isChatKey(chat) && ownedBefore(chat, root) && !ownsNow(chat, root) ? [chat] : []
  })
}

/** Whether a pane is a root pane: it holds rooms' parents and nothing else. */
export function isRootPane(
  group: Pick<TabGroup, 'tabOrder'> | undefined,
  roots: ReadonlySet<string>
): boolean {
  return !!group && group.tabOrder.length > 0 && group.tabOrder.every((id) => roots.has(id))
}

/**
 * placeNewTab's last rule: a root pane holds only rooms' parents, so a new tab bound for one (a
 * link in a page room's parent, its pane's "+", an agent's view) goes to the room's right pane,
 * and one that landed there moves there.
 */
export function outOfRootPane(placement: Placement, state: PlaceState): Placement {
  const right = state.rooms.panes[state.worktreeId]?.right
  const roots = roomRootIds(state.rooms, state.owners.links)
  const landed = state.landed?.tab.id
  if (!right || roots.size === 0 || placement.action !== 'create' || roots.has(landed ?? '')) {
    return placement
  }
  const rootPane = (id: string | null | undefined): boolean => {
    const order = state.groups.find((group) => group.id === id)?.tabOrder ?? []
    return isRootPane({ tabOrder: order.filter((tabId) => tabId !== landed) }, roots)
  }
  const pane = rootPane(placement.pane) ? right : placement.pane
  const move = placement.move ?? (rootPane(state.landed?.pane) ? right : undefined)
  return { ...placement, pane, ...(move ? { move } : {}) }
}
