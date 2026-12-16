/** A child workspace in the tree under a space, with its own child workspaces. */
export type LineageNode = { id: string; children: readonly LineageNode[] }

/**
 * The child workspaces under the roots, as a tree. Each workspace shows once, so a looping record
 * or a child of two roots cannot repeat or recurse forever.
 */
export function lineageTree(
  roots: readonly string[],
  childrenOf: (id: string) => readonly string[]
): LineageNode[] {
  const seen = new Set<string>(roots)
  const build = (id: string): LineageNode[] => {
    const nodes: LineageNode[] = []
    for (const child of childrenOf(id)) {
      if (seen.has(child)) {
        continue
      }
      seen.add(child)
      nodes.push({ id: child, children: build(child) })
    }
    return nodes
  }
  return roots.flatMap(build)
}

/** The parent workspaces above a workspace, the top one first. Stops at a loop. */
export function lineagePath(id: string, parentOf: (id: string) => string | undefined): string[] {
  const path: string[] = []
  const seen = new Set([id])
  let parent = parentOf(id)
  while (parent && !seen.has(parent)) {
    seen.add(parent)
    path.unshift(parent)
    parent = parentOf(parent)
  }
  return path
}

/** Every workspace under a node, not the node itself. */
export function descendantIds(node: LineageNode): string[] {
  return node.children.flatMap((child) => [child.id, ...descendantIds(child)])
}
