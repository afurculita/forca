import type { RoomTreeNode } from './room-tree-model'

/**
 * Forca fork (fleet/plans/room-tree.md, step 6): views opened from a view no chat owns. Each one
 * records the view it came from; the top view of such a tree is a room's root with no chat yet.
 */
export type LooseLink = { from: string; at: number }
export type LooseLinks = Readonly<Record<string, LooseLink>>
export type LooseLinksByWorkspace = Readonly<Record<string, LooseLinks>>

const NO_LINKS: LooseLinks = {}

export function workspaceLooseLinks(
  byWorkspace: LooseLinksByWorkspace,
  worktreeId: string
): LooseLinks {
  return byWorkspace[worktreeId] ?? NO_LINKS
}

/** The views above a view, nearest first. Stops before a loop. */
function ancestors(loose: LooseLinks, tabId: string): string[] {
  const chain: string[] = []
  const seen = new Set([tabId])
  for (let step = loose[tabId]?.from; step && !seen.has(step); step = loose[step]?.from) {
    seen.add(step)
    chain.push(step)
  }
  return chain
}

/** Records that `tabId` was opened from `from`. Ignored when it would make a loop. */
export function addLooseLink(loose: LooseLinks, tabId: string, from: string, at: number): LooseLinks {
  if (tabId === from || ancestors(loose, from).includes(tabId)) {
    return loose
  }
  return { ...loose, [tabId]: { from, at } }
}

/**
 * The view closed or joined a chat: it leaves the tree, and its children move up to its parent.
 * Without a parent they become roots of their own.
 */
export function dropLooseTab(loose: LooseLinks, tabId: string): LooseLinks {
  const parent = loose[tabId]?.from
  let changed = Object.hasOwn(loose, tabId)
  const next: Record<string, LooseLink> = {}
  for (const [id, link] of Object.entries(loose)) {
    if (id === tabId) {
      continue
    }
    if (link.from === tabId) {
      changed = true
      if (parent) {
        next[id] = { ...link, from: parent }
      }
      continue
    }
    next[id] = link
  }
  return changed ? next : loose
}

/** Every view in the tree under `rootId`, nearest first. */
export function looseDescendants(loose: LooseLinks, rootId: string): string[] {
  return Object.keys(loose).filter((id) => ancestors(loose, id).includes(rootId))
}

/**
 * The Tabs list as trees. `listed` is the list's rows in their order. A view goes under its
 * nearest listed ancestor; a view with none stays at the top. Children keep the order they were
 * opened in.
 */
export function looseTrees(
  loose: LooseLinks,
  listed: readonly string[]
): { top: string[]; children: ReadonlyMap<string, RoomTreeNode[]> } {
  const inList = new Set(listed)
  const nodes = new Map<string, RoomTreeNode>(
    listed.map((id) => [id, { tabId: id, at: loose[id]?.at ?? 0, children: [] }])
  )
  const top: string[] = []
  for (const id of listed) {
    const parent = ancestors(loose, id).find((step) => inList.has(step))
    const parentNode = parent ? nodes.get(parent) : undefined
    const node = nodes.get(id)
    if (parentNode && node) {
      parentNode.children.push(node)
    } else {
      top.push(id)
    }
  }
  const byOpenTime = (list: RoomTreeNode[]): void => {
    list.sort((a, b) => a.at - b.at)
    list.forEach((node) => byOpenTime(node.children))
  }
  const children = new Map<string, RoomTreeNode[]>()
  for (const id of top) {
    const node = nodes.get(id)
    if (node && node.children.length > 0) {
      byOpenTime(node.children)
      children.set(id, node.children)
    }
  }
  return { top, children }
}

/** The rows of a tree, top to bottom, with their depth (0 right under the root). */
export function looseTreeRows(
  nodes: readonly RoomTreeNode[],
  depth = 0
): { tabId: string; depth: number }[] {
  return nodes.flatMap((node) => [
    { tabId: node.tabId, depth },
    ...looseTreeRows(node.children, depth + 1)
  ])
}

/** Reads saved loose links, dropping anything malformed. */
export function parseLooseLinks(raw: unknown): LooseLinksByWorkspace {
  if (typeof raw !== 'object' || raw === null) {
    return {}
  }
  const out: Record<string, Record<string, LooseLink>> = {}
  for (const [worktreeId, links] of Object.entries(raw)) {
    if (typeof links !== 'object' || links === null) {
      continue
    }
    const kept: Record<string, LooseLink> = {}
    for (const [tabId, link] of Object.entries(links)) {
      const from: unknown = (link as { from?: unknown })?.from
      const at: unknown = (link as { at?: unknown })?.at
      if (typeof from === 'string' && typeof at === 'number') {
        kept[tabId] = { from, at }
      }
    }
    out[worktreeId] = kept
  }
  return out
}
