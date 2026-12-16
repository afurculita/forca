/** A child workspace in the tree under a space, with its own child workspaces. */
export type LineageNode = { id: string; children: readonly LineageNode[] }

/**
 * The child workspaces under the roots, as a tree. A root that is the child of another root (such
 * as a second workspace in the same folder project) shows under that root, not as a root. Each
 * workspace shows once, so a looping record or a child of two roots cannot repeat or recurse.
 */
export function lineageTree(
  allRoots: readonly string[],
  childrenOf: (id: string) => readonly string[]
): LineageNode[] {
  const nested = new Set(allRoots.flatMap((root) => childrenOf(root)))
  const roots = allRoots.filter((root) => !nested.has(root))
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

/**
 * Each space's parent space: the space holding the parent of the first of its workspaces whose
 * parent is in another space. Edges that would make a loop are dropped.
 */
export function spaceParents(
  spaceIds: readonly string[],
  workspacesOf: (space: string) => readonly string[],
  parentOf: (workspaceId: string) => string | undefined,
  spaceOf: (workspaceId: string) => string | undefined
): Map<string, string> {
  const known = new Set(spaceIds)
  const parents = new Map<string, string>()
  for (const space of spaceIds) {
    for (const workspace of workspacesOf(space)) {
      const parentWorkspace = parentOf(workspace)
      const parent = parentWorkspace ? spaceOf(parentWorkspace) : undefined
      if (parent && parent !== space && known.has(parent)) {
        parents.set(space, parent)
        break
      }
    }
  }
  for (const space of spaceIds) {
    const seen = new Set([space])
    let parent = parents.get(space)
    while (parent && !seen.has(parent)) {
      seen.add(parent)
      parent = parents.get(parent)
    }
    if (parent === space) {
      parents.delete(space)
    }
  }
  return parents
}

/** A heading in the All sheet's tree view: the spaces under `path`'s last space. */
export type SpaceTreeSection = { key: string; path: readonly string[]; spaces: readonly string[] }

/**
 * The All sheet's tree view: first the top spaces (with children and no parent), then one
 * section per parent in tree order, its path from the top. `loose` holds the spaces in no tree.
 */
export function spaceTreeSections(
  spaceIds: readonly string[],
  parents: ReadonlyMap<string, string>
): { sections: SpaceTreeSection[]; loose: string[] } {
  const children = new Map<string, string[]>()
  for (const space of spaceIds) {
    const parent = parents.get(space)
    if (parent) {
      const list = children.get(parent)
      if (list) {
        list.push(space)
      } else {
        children.set(parent, [space])
      }
    }
  }
  const tops = spaceIds.filter((space) => !parents.has(space) && children.has(space))
  const sections: SpaceTreeSection[] = []
  if (tops.length > 0) {
    sections.push({ key: 'top', path: [], spaces: tops })
  }
  const visit = (space: string, path: readonly string[]): void => {
    const kids = children.get(space)
    if (!kids) {
      return
    }
    const here = [...path, space]
    sections.push({ key: space, path: here, spaces: kids })
    for (const kid of kids) {
      visit(kid, here)
    }
  }
  for (const top of tops) {
    visit(top, [])
  }
  const loose = spaceIds.filter((space) => !parents.has(space) && !children.has(space))
  return { sections, loose }
}
