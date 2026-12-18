// Forca fork (fleet/plans/dev-pill.md, step 2): classes for the dev panel. The tiles are the same
// menu items the old badge menu had, laid out as a grid, so their names and handlers stay. Each
// tile sits in a `display: contents` wrapper that pins it (step 3), hence `&>*>`.

// Written out in full: Tailwind only finds class names it can read whole in the source.
export const TILE_GRID = [
  'grid grid-cols-4 gap-1',
  '[&>*>[role=menuitem]]:min-h-[54px] [&>*>[role=menuitem]]:flex-col [&>*>[role=menuitem]]:justify-start [&>*>[role=menuitem]]:gap-1 [&>*>[role=menuitem]]:rounded-lg',
  '[&>*>[role=menuitem]]:px-1 [&>*>[role=menuitem]]:pt-2 [&>*>[role=menuitem]]:pb-1.5 [&>*>[role=menuitem]]:text-center [&>*>[role=menuitem]]:text-[10.5px] [&>*>[role=menuitem]]:leading-[1.2]',
  '[&>*>[role=menuitem]]:hover:bg-foreground/[0.06]',
  // Icons a little larger; a submenu's chevron (its last icon) is not shown on a tile.
  '[&>*>[role=menuitem]>svg]:size-4! [&>*>[role=menuitem]>svg:last-child:not(:first-child)]:hidden',
  // A tile shows only its name, not a second hint line.
  '[&>*>[role=menuitem]_span_span+span]:hidden'
].join(' ')

/** On a tile's wrapper: the small dot that marks a pinned tool (step 3). */
export const PIN_DOT = [
  '[&>[role=menuitem]]:relative [&>[role=menuitem]]:after:absolute [&>[role=menuitem]]:after:top-1 [&>[role=menuitem]]:after:right-1.5',
  '[&>[role=menuitem]]:after:size-[5px] [&>[role=menuitem]]:after:rounded-full [&>[role=menuitem]]:after:bg-callout-note'
].join(' ')

export const PANEL_SECTION =
  'mx-0.5 mt-2 mb-1 text-[10px] tracking-wider text-muted-foreground uppercase'

/**
 * On a row of panel actions (header, errors foot): its menu items as small buttons. An item marks
 * itself `data-forca-panel-button` (icon and words) or `data-forca-panel-icon` (icon only), so the
 * menu items keep their own static classes.
 */
export const PANEL_ACTIONS = [
  '[&_[data-forca-panel-button]]:h-6 [&_[data-forca-panel-button]]:gap-1 [&_[data-forca-panel-button]]:rounded-md [&_[data-forca-panel-button]]:bg-foreground/[0.06]',
  '[&_[data-forca-panel-button]]:px-2 [&_[data-forca-panel-button]]:py-0 [&_[data-forca-panel-button]]:text-[11.5px] [&_[data-forca-panel-button]_svg]:size-3.5!',
  '[&_[data-forca-panel-icon]]:size-6 [&_[data-forca-panel-icon]]:justify-center [&_[data-forca-panel-icon]]:rounded-md [&_[data-forca-panel-icon]]:bg-foreground/[0.06]',
  '[&_[data-forca-panel-icon]]:p-0 [&_[data-forca-panel-icon]_svg]:size-3.5!'
].join(' ')

/** On the quick switches' row: each switch a round chip; amber (`data-on`) when it changes the page. */
export const SWITCH_ROW = [
  '[&_[data-forca-panel-switch]]:h-6 [&_[data-forca-panel-switch]]:gap-1 [&_[data-forca-panel-switch]]:rounded-full [&_[data-forca-panel-switch]]:bg-foreground/[0.06]',
  '[&_[data-forca-panel-switch]]:px-2 [&_[data-forca-panel-switch]]:py-0 [&_[data-forca-panel-switch]]:text-[11.5px] [&_[data-forca-panel-switch]]:text-muted-foreground',
  // No check mark: the chip's color says it is on.
  '[&_[data-forca-panel-switch]>span:first-child]:hidden [&_[data-forca-panel-switch]_svg]:size-3.5!',
  '[&_[data-forca-panel-switch][data-on]]:bg-status-warning-background [&_[data-forca-panel-switch][data-on]]:text-status-warning-text',
  '[&_[data-forca-panel-switch][data-on]_svg]:text-status-warning-text!'
].join(' ')
