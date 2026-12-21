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
