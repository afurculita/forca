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

// Forca fork: an outside split (simple-screens.md, build step 6) draws its parts as cards. The
// splits that join the cards are not in main's layout: they are marked so the tree draws them as
// cards with a gap, and no divider.
const CARD_SPLITS = new WeakSet<TabGroupLayoutNode>()

/** One part's card: what it draws, and where that sits in main's layout ('' for one pane). */
export type SplitCard = { node: TabGroupLayoutNode; path: string }

/**
 * The cards of an outside split joined into one drawn tree, first to last, each the same size.
 * Each card's own splits keep their real place, so a room's divider inside its card still saves.
 */
export function cardSplitLayout(
  cards: readonly SplitCard[],
  direction: 'row' | 'column'
): TabGroupLayoutNode | null {
  const drawn = cards.map((card) => {
    if (card.node.type === 'leaf') {
      return card.node
    }
    // A copy, so the mark belongs to this drawing alone.
    const node = { ...card.node }
    REAL_PATHS.set(node, card.path)
    return node
  })
  const join = (from: number): TabGroupLayoutNode | null => {
    const first = drawn[from]
    if (!first) {
      return null
    }
    const rest = join(from + 1)
    if (!rest) {
      return first
    }
    const node: TabGroupLayoutNode = {
      type: 'split',
      direction: direction === 'row' ? 'horizontal' : 'vertical',
      first,
      second: rest,
      ratio: 1 / (drawn.length - from)
    }
    CARD_SPLITS.add(node)
    return node
  }
  return join(0)
}

/** Whether a drawn split joins an outside split's cards. */
export function isCardSplit(node: TabGroupLayoutNode): boolean {
  return CARD_SPLITS.has(node)
}

/** An outside split's cards, first to last, from its drawn tree. */
export function splitCards(node: TabGroupLayoutNode): TabGroupLayoutNode[] {
  return node.type === 'split' && isCardSplit(node)
    ? [node.first, ...splitCards(node.second)]
    : [node]
}
