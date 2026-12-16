/**
 * Forca fork (fleet/plans/link-routing.md, step 2): what the renderer's link router asks main to
 * do, and the Arc rules main reads from disk for the import.
 */

export const FLEET_LINK_ROUTING_CHANNELS = {
  openLinkWindow: 'fleet:linkRouting:openLinkWindow',
  openInSystemBrowser: 'fleet:linkRouting:openInSystemBrowser',
  readArcRules: 'fleet:linkRouting:readArcRules'
} as const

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
}
