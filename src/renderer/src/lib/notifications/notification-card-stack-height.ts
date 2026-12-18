/** Keep corner notifications anchored above the status bar as workspace layouts change. */
// Forca fork: and above the space dock while it shows (fleet/spaces/use-dock-clearance.ts).
export const NOTIFICATION_CARD_STACK_BOTTOM =
  'max(2.5rem, calc(var(--forca-space-dock-clearance, 0px) + 0.5rem))'

/** The notification card stack's height plus its gap, unset while empty; the toaster sits above it. */
export const NOTIFICATION_CARD_STACK_HEIGHT_VAR = '--notification-card-stack-height'
