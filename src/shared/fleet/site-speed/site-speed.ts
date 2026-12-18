// Forca fork: open a site's connections before the person goes there (fleet/plans/essential-sites.md,
// step 2, LOCAL-396). Chromium then skips the DNS, TCP and TLS round trips on the real load.

export const FLEET_SITE_SPEED_CHANNELS = {
  /** Renderer → main: the address the person is about to open from a page's address bar. */
  preconnect: 'fleet:siteSpeed:preconnect',
  /** Renderer → main: the person's most-used sites, warmed once after launch. */
  warmSites: 'fleet:siteSpeed:warmSites'
} as const

export type FleetSiteSpeedApi = {
  /**
   * Opens connections for `url` in the session of the page whose guest has this id, so the
   * sign-in profile matches the tab. Null: the default browser profile.
   */
  preconnect: (guestWebContentsId: number | null, url: string) => void
  /** Opens connections to these sites in the default browser profile. */
  warmSites: (urls: string[]) => void
}

/** How many most-used sites are warmed after launch. */
export const WARM_SITES_COUNT = 5
