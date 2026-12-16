import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'

// Forca fork: each room draws only its own panes (fleet/plans/shared-tabs.md, step 7). The drawn
// tree then differs from main's, so each split drawn remembers its real path: dragging its
// divider must resize that split in main's layout.
const REAL_PATHS = new WeakMap<TabGroupLayoutNode, string>()

function childPath(path: string, side: 'first' | 'second'): string {
  return path.length > 0 ? `${path}.${side}` : side
}

/**
 * The layout drawn without the `hidden` panes: a split with one half hidden shows the other half
 * alone. Null when every pane is hidden. Hidden panes stay in main's layout, so their pages and
 * terminals keep running.
 */
export function pruneLayout(
  layout: TabGroupLayoutNode,
  hidden: ReadonlySet<string>,
  path = ''
): TabGroupLayoutNode | null {
  if (layout.type === 'leaf') {
    return hidden.has(layout.groupId) ? null : layout
  }
  const first = pruneLayout(layout.first, hidden, childPath(path, 'first'))
  const second = pruneLayout(layout.second, hidden, childPath(path, 'second'))
  if (!first || !second) {
    return first ?? second
  }
  const node =
    first === layout.first && second === layout.second ? layout : { ...layout, first, second }
  REAL_PATHS.set(node, path)
  return node
}

/** Where a split drawn by pruneLayout sits in main's layout; undefined for any other node. */
export function realSplitPath(node: TabGroupLayoutNode): string | undefined {
  return REAL_PATHS.get(node)
}
