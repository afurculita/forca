// Forca fork (fleet/plans/dev-pill.md): shared classes for the dev pill's segments. Colors come
// from theme tokens, so the pill reads the same in light and dark.

/** One segment: the pill is `overflow-hidden`, so the focus ring is drawn inside. */
export const PILL_SEGMENT =
  'flex h-full shrink-0 items-center gap-1 px-1.5 text-[11px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'

/** A change to how the page behaves (rule 3: changes stay loud). */
export const PILL_OVERRIDE = 'bg-status-warning-background text-status-warning-text'

export const PILL_ERROR = 'bg-destructive/10 text-destructive hover:bg-destructive/15'
