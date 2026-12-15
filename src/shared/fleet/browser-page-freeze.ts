// Forca fork: a page hidden a while is paused, and a page kept loaded never is nor is freed by
// Memory Saver (fleet/SEAMS.md, "Page freeze and Keep loaded").

export const FLEET_PAGE_FREEZE_CHANNELS = {
  /** Renderer → main: every browser page id the person keeps loaded. */
  setKeptLoaded: 'fleet:pageFreeze:setKeptLoaded'
} as const

export type FleetPageFreezeApi = {
  setKeptLoaded: (browserPageIds: string[]) => void
}

/** Like Chrome, a page is paused after five minutes out of sight. */
export const PAGE_FREEZE_AFTER_MS = 5 * 60_000
