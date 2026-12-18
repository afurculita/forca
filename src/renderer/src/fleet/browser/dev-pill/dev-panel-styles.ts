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

export const HEADER_BUTTON =
  'h-6 gap-1 rounded-md bg-foreground/[0.06] px-2 py-0 text-[11.5px] [&_svg]:size-3.5!'

export const HEADER_ICON =
  'size-6 justify-center rounded-md bg-foreground/[0.06] p-0 [&_svg]:size-3.5!'

/** A quick switch: a round chip; amber when it changes the page. */
export const SWITCH_CHIP =
  'h-6 gap-1 rounded-full bg-foreground/[0.06] px-2 py-0 text-[11.5px] text-muted-foreground [&>span:first-child]:hidden [&_svg]:size-3.5!'

export const SWITCH_ON =
  'bg-status-warning-background text-status-warning-text [&_svg]:text-status-warning-text!'
