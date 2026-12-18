import { chatOpenTabIds, tabParent, type ChatKey, type WorkspaceTabOwners } from './tab-owner-model'

/**
 * A room's views as a tree (fleet/plans/room-tree.md), for the room map. The chat is the root and
 * is not a node: the top level is what sits right under the chat. Children keep the order they
 * were opened in. The sidebar and the tab rows list them flat (roomTabRows).
 */
export type RoomTreeNode = { tabId: string; at: number; children: RoomTreeNode[] }

/**
 * Builds the tree of a chat's open views. `openTabIds` limits it to tabs still in the strip. A view
 * whose parent is not in the tree goes under its nearest ancestor that is, or to the top. Broken
 * saved parents that loop put every view in the loop at the top, so none is lost.
 */
export function roomTree(
  owners: WorkspaceTabOwners,
  chat: ChatKey,
  openTabIds?: ReadonlySet<string>
): RoomTreeNode[] {
  const ids = chatOpenTabIds(owners, chat).filter((id) => !openTabIds || openTabIds.has(id))
  const inTree = new Set(ids)
  const nodes = new Map<string, RoomTreeNode>()
  for (const id of ids) {
    nodes.set(id, { tabId: id, at: owners.links[id]?.at ?? 0, children: [] })
  }
  const top: RoomTreeNode[] = []
  for (const id of ids) {
    const node = nodes.get(id)
    if (!node) {
      continue
    }
    const parent = shownParent(owners, id, inTree)
    const parentNode = parent ? nodes.get(parent) : undefined
    ;(parentNode ? parentNode.children : top).push(node)
  }
  return top
}

/** The nearest ancestor that is in the tree, or null for the top (also when the chain loops). */
function shownParent(
  owners: WorkspaceTabOwners,
  tabId: string,
  inTree: ReadonlySet<string>
): string | null {
  const chain: string[] = []
  const seen = new Set([tabId])
  for (let step = tabParent(owners, tabId); step; step = tabParent(owners, step)) {
    if (seen.has(step)) {
      return null
    }
    seen.add(step)
    chain.push(step)
  }
  return chain.find((id) => inTree.has(id)) ?? null
}

/** A pane and its tabs in strip order, as the layout keeps them. */
export type PaneTabOrder = { id: string; tabOrder: readonly string[] }

/**
 * A room's tabs as its sidebar rows list them (fleet/plans/simple-screens.md, "Inside a room"):
 * flat, one list per pane, each in its pane's tab order, so the rows match the tab rows. The room's
 * right-side panes come first, in order; tabs in other panes follow; tabs in no pane come last.
 * Panes with none of the tabs are left out.
 */
export function roomTabRows(
  tabIds: readonly string[],
  panes: readonly PaneTabOrder[],
  roomPanes: readonly string[]
): string[][] {
  const left = new Set(tabIds)
  const ordered = [
    ...roomPanes.flatMap((id) => panes.filter((pane) => pane.id === id)),
    ...panes.filter((pane) => !roomPanes.includes(pane.id))
  ]
  const lists: string[][] = []
  for (const pane of ordered) {
    const list = pane.tabOrder.filter((id) => left.delete(id))
    if (list.length > 0) {
      lists.push(list)
    }
  }
  const rest = tabIds.filter((id) => left.has(id))
  return rest.length > 0 ? [...lists, rest] : lists
}
