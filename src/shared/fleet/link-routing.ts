/**
 * Forca fork (fleet/plans/link-routing.md, steps 2–3): what the renderer's link router asks main to
 * do, and the Arc rules main reads from disk for the import.
 */

export const FLEET_LINK_ROUTING_CHANNELS = {
  openLinkWindow: 'fleet:linkRouting:openLinkWindow',
  openInSystemBrowser: 'fleet:linkRouting:openInSystemBrowser',
  readArcRules: 'fleet:linkRouting:readArcRules',
  senderTitle: 'fleet:linkRouting:senderTitle'
} as const

/**
 * The app that sent an outside link (step 3, "who sent it"): the app in front when the link came,
 * Forca left out. Reading it needs no permission. `arrivalId` asks main for its window title.
 */
export type LinkSender = {
  name: string
  /** The Mac bundle id, like `com.tinyspeck.slackmacgap`; rules match on it. */
  bundleId: string
  arrivalId: string
}

/** One Arc "Air Traffic Control" route, as Arc stored it. */
export type ArcRule = {
  /** Arc matches "contains" (any part of the address) or "is equal to" (the whole address). */
  match: { kind: 'contains' | 'exact'; value: string }
  destination:
    | { kind: 'space'; arcSpaceId: string; arcSpaceName: string | null }
    | { kind: 'most-recent' }
    | { kind: 'little-arc' }
}

export type ArcRulesRead = { found: false } | { found: true; rules: ArcRule[]; skipped: number }

export type FleetLinkRoutingApi = {
  /** Opens the link window for a web address. */
  openLinkWindow: (url: string) => Promise<void>
  /** Opens a web address in the browser that was the default before Forca. */
  openInSystemBrowser: (url: string) => Promise<void>
  /** Arc's routes from `~/Library/Application Support/Arc`, with its space names. */
  readArcRules: () => Promise<ArcRulesRead>
  /**
   * The front window title of the app that sent a link (the Slack channel, the email subject).
   * Null without Accessibility for Forca's computer-use helper, or when the app shows none.
   */
  senderTitle: (arrivalId: string) => Promise<string | null>
}
