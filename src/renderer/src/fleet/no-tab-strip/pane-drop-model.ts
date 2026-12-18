import type { TabSplitDirection } from '@/store/slices/tabs/tabs-slice-contract'

/** Where a dragged row lands on a pane: into it, or a new split on one of its sides. */
export type PaneDropZone = 'center' | TabSplitDirection

// An edge band is this share of the pane's width or height.
const EDGE_SHARE = 0.25

/**
 * The zone under the pointer, from its place in the pane (0 to 1 on each axis). Near an edge it
 * splits that side; the nearest edge wins in a corner. The middle moves the tab in, when allowed.
 */
export function zoneAt(x: number, y: number, centerAllowed: boolean): PaneDropZone {
  const edges: [PaneDropZone, number][] = [
    ['left', x],
    ['right', 1 - x],
    ['up', y],
    ['down', 1 - y]
  ]
  const [nearest, distance] = edges.reduce((best, edge) => (edge[1] < best[1] ? edge : best))
  return distance < EDGE_SHARE || !centerAllowed ? nearest : 'center'
}

/**
 * Which drops a pane offers for a dragged tab. Its own pane takes no move, and splits only when
 * the tab is not alone there (a split would leave an empty pane). Another pane takes the move only
 * when it takes that kind of tab; any pane can be split.
 */
export function paneDropOffer(input: {
  paneId: string
  tabPaneId: string
  tabsInTabPane: number
  paneTakesTab: boolean
}): { center: boolean; edges: boolean } {
  if (input.paneId === input.tabPaneId) {
    return { center: false, edges: input.tabsInTabPane > 1 }
  }
  return { center: input.paneTakesTab, edges: true }
}
