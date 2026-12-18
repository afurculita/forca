// Forca fork (fleet/plans/dev-pill.md, step 5): arrow keys in the dev panel's tile grids. The
// menu alone moves one item per key; in a grid of four columns, ← → move along a row and ↑ ↓
// move between rows, into the next or previous group at the same column.

/** Columns in a tile grid (`TILE_GRID`). */
export const TILE_COLUMNS = 4

export type TileSpot = { grid: number; index: number }

/**
 * Where an arrow key goes from a tile. `sizes`: how many tiles each grid has, in order.
 * Null leaves the key to the menu (out of the grids, or a key that is not an arrow).
 */
export function tileStep(sizes: readonly number[], from: TileSpot, key: string): TileSpot | null {
  const size = sizes[from.grid] ?? 0
  const column = from.index % TILE_COLUMNS
  const row = Math.floor(from.index / TILE_COLUMNS)
  const lastRow = (count: number): number => Math.floor((count - 1) / TILE_COLUMNS)
  const nonEmpty = (start: number, step: 1 | -1): number => {
    let grid = start
    while (grid >= 0 && grid < sizes.length && (sizes[grid] ?? 0) === 0) {
      grid += step
    }
    return grid >= 0 && grid < sizes.length ? grid : -1
  }
  if (key === 'ArrowRight') {
    if (from.index + 1 < size) {
      return { grid: from.grid, index: from.index + 1 }
    }
    const next = nonEmpty(from.grid + 1, 1)
    return next === -1 ? null : { grid: next, index: 0 }
  }
  if (key === 'ArrowLeft') {
    if (from.index > 0) {
      return { grid: from.grid, index: from.index - 1 }
    }
    const previous = nonEmpty(from.grid - 1, -1)
    return previous === -1 ? null : { grid: previous, index: (sizes[previous] ?? 1) - 1 }
  }
  if (key === 'ArrowDown') {
    if (row < lastRow(size)) {
      return { grid: from.grid, index: Math.min(from.index + TILE_COLUMNS, size - 1) }
    }
    const next = nonEmpty(from.grid + 1, 1)
    return next === -1 ? null : { grid: next, index: Math.min(column, (sizes[next] ?? 1) - 1) }
  }
  if (key === 'ArrowUp') {
    if (row > 0) {
      return { grid: from.grid, index: from.index - TILE_COLUMNS }
    }
    const previous = nonEmpty(from.grid - 1, -1)
    if (previous === -1) {
      return null
    }
    const count = sizes[previous] ?? 1
    return { grid: previous, index: Math.min(lastRow(count) * TILE_COLUMNS + column, count - 1) }
  }
  return null
}

/** The tiles of each grid in the panel, as the menu items to focus. */
function tileGrids(panel: HTMLElement): HTMLElement[][] {
  return [...panel.querySelectorAll<HTMLElement>('[data-forca-tile-grid]')].map((grid) => [
    ...grid.querySelectorAll<HTMLElement>(':scope > * > [role^="menuitem"]')
  ])
}

/**
 * On the panel, in the capture phase (before the menu's own one-step arrows). → on a tile that
 * opens a submenu is left to the menu, so it still opens the submenu.
 */
export function onPanelArrowKey(event: React.KeyboardEvent<HTMLElement>): void {
  const target = event.target
  if (!(target instanceof HTMLElement) || !target.matches('[role^="menuitem"]')) {
    return
  }
  if (event.key === 'ArrowRight' && target.getAttribute('aria-haspopup') === 'menu') {
    return
  }
  const grids = tileGrids(event.currentTarget)
  const grid = grids.findIndex((tiles) => tiles.includes(target))
  if (grid === -1) {
    return
  }
  const from = { grid, index: grids[grid]?.indexOf(target) ?? 0 }
  const to = tileStep(
    grids.map((tiles) => tiles.length),
    from,
    event.key
  )
  if (!to) {
    return
  }
  event.preventDefault()
  event.stopPropagation()
  grids[to.grid]?.[to.index]?.focus()
}
