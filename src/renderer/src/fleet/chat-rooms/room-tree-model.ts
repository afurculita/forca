import { chatOpenTabIds, tabParent, type ChatKey, type WorkspaceTabOwners } from './tab-owner-model'

/**
 * A room's views as a tree (fleet/plans/room-tree.md). The chat is the root and is not a node:
 * the top level is what sits right under the chat. Children keep the order they were opened in.
 */
export type RoomTreeNode = { tabId: string; at: number; children: RoomTreeNode[] }

/** One row of the folded tree, top to bottom. */
export type RoomTreeRow =
  | {
      kind: 'tab'
      tabId: string
      depth: number
      /** Its children are shown below it. */
      expanded: boolean
      /** How many views are folded inside it ("+3"); 0 when expanded or a leaf. */
      foldedCount: number
    }
  | {
      kind: 'more'
      /** The level it opens: the parent's tab id, or `ROOM_ROOT_LEVEL` for the top level. */
      level: string
      depth: number
      count: number
    }

/** Key of the top level (right under the chat) in `openLevels`. */
export const ROOM_ROOT_LEVEL = ''

export type RoomFoldOptions = {
  /** Views on screen now. The path to each one is open. */
  onScreen: readonly string[]
  /** Views that always show, with the path to them open: running terminals, new views. */
  keep: ReadonlySet<string>
  /** How many of the newest views stay visible at each open level. */
  newest: number
  /** Levels whose "N more" row was opened, so all their views show. */
  openLevels: ReadonlySet<string>
}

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

/**
 * The rows the sidebar shows. Only the paths to the views on screen and to the `keep` views are
 * open. At each open level, those views plus the `newest` ones show; the rest fold into one
 * "N more" row. A shown view that is not on an open path folds its children into "+N".
 */
export function foldRoomTree(
  tree: readonly RoomTreeNode[],
  options: RoomFoldOptions
): RoomTreeRow[] {
  const open = new Set<string>()
  for (const id of [...options.onScreen, ...options.keep]) {
    const ancestors = roomTabAncestors(tree, id)
    if (ancestors) {
      ancestors.forEach((ancestor) => open.add(ancestor))
      open.add(id)
    }
  }
  const rows: RoomTreeRow[] = []
  const showLevel = (nodes: readonly RoomTreeNode[], depth: number, level: string): void => {
    const newest = new Set(
      [...nodes]
        .sort((a, b) => b.at - a.at)
        .slice(0, Math.max(0, options.newest))
        .map((node) => node.tabId)
    )
    const showAll = options.openLevels.has(level)
    let hidden = 0
    for (const node of nodes) {
      if (showAll || open.has(node.tabId) || newest.has(node.tabId)) {
        showNode(node, depth)
      } else {
        hidden += 1
      }
    }
    if (hidden > 0) {
      rows.push({ kind: 'more', level, depth, count: hidden })
    }
  }
  const showNode = (node: RoomTreeNode, depth: number): void => {
    const expanded = node.children.length > 0 && open.has(node.tabId)
    rows.push({
      kind: 'tab',
      tabId: node.tabId,
      depth,
      expanded,
      foldedCount: expanded ? 0 : countBelow(node)
    })
    if (expanded) {
      showLevel(node.children, depth + 1, node.tabId)
    }
  }
  showLevel(tree, 0, ROOM_ROOT_LEVEL)
  return rows
}

function countBelow(node: RoomTreeNode): number {
  return node.children.reduce((sum, child) => sum + 1 + countBelow(child), 0)
}

/** Every view in sidebar order (parent before its children), for ⌃Tab. */
export function roomTreeOrder(tree: readonly RoomTreeNode[]): string[] {
  return tree.flatMap((node) => [node.tabId, ...roomTreeOrder(node.children)])
}

/**
 * The views above a view, top first, for the breadcrumb. Empty for a view right under the chat;
 * null when the view is not in the tree.
 */
export function roomTabAncestors(tree: readonly RoomTreeNode[], tabId: string): string[] | null {
  for (const node of tree) {
    if (node.tabId === tabId) {
      return []
    }
    const below = roomTabAncestors(node.children, tabId)
    if (below) {
      return [node.tabId, ...below]
    }
  }
  return null
}
