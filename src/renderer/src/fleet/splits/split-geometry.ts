import type {
  TabGroupLayoutNode,
  TabGroupSplitDirection
} from '../../../../shared/workspace-layout/tab-groups/tab-types'

/** Forca fork: where splits sit, for the split keys (fleet/plans/split-layouts.md). */

export type SplitSide = 'left' | 'right' | 'up' | 'down'

/** A split's box inside the workspace, which is 1 wide and 1 tall. */
export type SplitBox = { x: number; y: number; w: number; h: number }

const EPSILON = 1e-6

/** The path of a child split, as the divider code names it ("first", "first.second", …). */
function childPath(path: string, child: 'first' | 'second'): string {
  return path.length > 0 ? `${path}.${child}` : child
}

/** Each split's box, from the saved divider positions. */
export function splitBoxes(layout: TabGroupLayoutNode): Map<string, SplitBox> {
  const boxes = new Map<string, SplitBox>()
  const walk = (node: TabGroupLayoutNode, box: SplitBox): void => {
    if (node.type === 'leaf') {
      boxes.set(node.groupId, box)
      return
    }
    const ratio = node.ratio ?? 0.5
    if (node.direction === 'horizontal') {
      walk(node.first, { ...box, w: box.w * ratio })
      walk(node.second, { ...box, x: box.x + box.w * ratio, w: box.w * (1 - ratio) })
    } else {
      walk(node.first, { ...box, h: box.h * ratio })
      walk(node.second, { ...box, y: box.y + box.h * ratio, h: box.h * (1 - ratio) })
    }
  }
  walk(layout, { x: 0, y: 0, w: 1, h: 1 })
  return boxes
}

/** Every split's group id, left to right and top to bottom as the tree lists them. */
export function splitGroupIds(layout: TabGroupLayoutNode): string[] {
  return layout.type === 'leaf'
    ? [layout.groupId]
    : [...splitGroupIds(layout.first), ...splitGroupIds(layout.second)]
}

/** The path of a group's leaf, or null when it is not in the layout. */
export function leafPath(layout: TabGroupLayoutNode, groupId: string, path = ''): string | null {
  if (layout.type === 'leaf') {
    return layout.groupId === groupId ? path : null
  }
  return (
    leafPath(layout.first, groupId, childPath(path, 'first')) ??
    leafPath(layout.second, groupId, childPath(path, 'second'))
  )
}

/**
 * The split beside `groupId` on `side`, or null at the workspace's edge. Of several, the nearest
 * one, then the one sharing the longest edge with it, then the first in the tree (top, left).
 * `isShown` skips splits out of sight.
 */
export function splitOnSide(
  layout: TabGroupLayoutNode,
  groupId: string,
  side: SplitSide,
  isShown: (groupId: string) => boolean = () => true
): string | null {
  const boxes = splitBoxes(layout)
  const from = boxes.get(groupId)
  if (!from) {
    return null
  }
  const across = side === 'left' || side === 'right'
  let best: { groupId: string; gap: number; shared: number } | null = null
  for (const [candidate, box] of boxes) {
    if (candidate === groupId || !isShown(candidate)) {
      continue
    }
    const gap =
      side === 'right'
        ? box.x - (from.x + from.w)
        : side === 'left'
          ? from.x - (box.x + box.w)
          : side === 'down'
            ? box.y - (from.y + from.h)
            : from.y - (box.y + box.h)
    if (gap < -EPSILON) {
      continue
    }
    const shared = across
      ? Math.min(from.y + from.h, box.y + box.h) - Math.max(from.y, box.y)
      : Math.min(from.x + from.w, box.x + box.w) - Math.max(from.x, box.x)
    if (shared <= EPSILON) {
      continue
    }
    const nearer = !best || gap < best.gap - EPSILON
    const asNearButLonger =
      !!best && Math.abs(gap - best.gap) <= EPSILON && shared > best.shared + EPSILON
    if (nearer || asNearButLonger) {
      best = { groupId: candidate, gap, shared }
    }
  }
  return best?.groupId ?? null
}

/** How many splits sit in a line along `direction`: columns for 'horizontal', rows for 'vertical'. */
function splitsInLine(node: TabGroupLayoutNode, direction: TabGroupSplitDirection): number {
  if (node.type === 'leaf') {
    return 1
  }
  const first = splitsInLine(node.first, direction)
  const second = splitsInLine(node.second, direction)
  return node.direction === direction ? first + second : Math.max(first, second)
}

/** The node at a divider path, or null. */
export function nodeAtPath(layout: TabGroupLayoutNode, path: string): TabGroupLayoutNode | null {
  let node: TabGroupLayoutNode = layout
  for (const step of path.length > 0 ? path.split('.') : []) {
    if (node.type !== 'split' || (step !== 'first' && step !== 'second')) {
      return null
    }
    node = node[step]
  }
  return node
}

/**
 * The divider positions that give every split under `node` the same room: three columns get a
 * third each, even when one column is itself cut into rows. `path` is the node's own path.
 */
export function evenSplitRatios(
  node: TabGroupLayoutNode,
  path = ''
): { path: string; ratio: number }[] {
  if (node.type === 'leaf') {
    return []
  }
  const first = splitsInLine(node.first, node.direction)
  const second = splitsInLine(node.second, node.direction)
  return [
    { path, ratio: first / (first + second) },
    ...evenSplitRatios(node.first, childPath(path, 'first')),
    ...evenSplitRatios(node.second, childPath(path, 'second'))
  ]
}
