// Forca fork: which theme a site gets, and the person's choices for it (fleet/plans/site-themes.md).
// The choice is kept with the reading view's per-site memory, so one place says how a site shows.
import { useReadingPrefs } from '../reading-prefs'
import { useReadingSites } from '../reading-site-memory'
import {
  readingSiteKey,
  setSiteLook,
  setSiteMode,
  type ReadingSite,
  type SiteMode
} from '../reading-sites'
import type { SiteLook } from './site-look'
import { SITE_RECIPES, siteRecipeFor, type SiteRecipe } from './site-theme-recipes'

export type ActiveSiteTheme = { recipe: SiteRecipe; look: SiteLook }

/**
 * The theme a site shows, or null. The person's on/off wins; with none, a site with a recipe made
 * for it gets its theme and any other site stays as served.
 */
export function activeSiteTheme(
  host: string | null,
  site: ReadingSite | undefined,
  themesOn: boolean
): ActiveSiteTheme | null {
  if (!host || !themesOn) {
    return null
  }
  const made = siteRecipeFor(host)
  if (!(site?.theme ?? made !== null)) {
    return null
  }
  const recipe = made ?? SITE_RECIPES.general
  return { recipe, look: site?.look ?? recipe.defaults }
}

/** The theme on the page at `url` right now. */
export function siteThemeFor(url: string): ActiveSiteTheme | null {
  const host = readingSiteKey(url)
  return activeSiteTheme(
    host,
    host ? useReadingSites.getState().sites[host] : undefined,
    useReadingPrefs.getState().themes
  )
}

/** The theme for `url`, kept current as choices change. */
export function useSiteTheme(url: string): ActiveSiteTheme | null {
  const host = readingSiteKey(url)
  const site = useReadingSites((s) => (host ? s.sites[host] : undefined))
  const themesOn = useReadingPrefs((s) => s.themes)
  return activeSiteTheme(host, site, themesOn)
}

/**
 * How a remembered site shows, from its record alone: the reading view when it opens by itself,
 * else the theme when the person turned it on (or left a recipe site alone), else the original.
 */
export function siteModeOf(host: string, site: ReadingSite): SiteMode {
  if (site.auto) {
    return 'reader'
  }
  return (site.theme ?? siteRecipeFor(host) !== null) ? 'theme' : 'original'
}

export function pickSiteMode(host: string, mode: SiteMode): void {
  useReadingSites.getState().update((sites) => setSiteMode(sites, host, mode, Date.now()))
}

/** Turns the theme on or off for a site; on, the reading view stops opening by itself there. */
export function setSiteThemeOn(host: string, on: boolean): void {
  useReadingSites
    .getState()
    .update((sites) =>
      setSiteMode(sites, host, on ? 'theme' : sites[host]?.auto ? 'reader' : 'original', Date.now())
    )
}

/** Changes part of the site's look; null goes back to the recipe's defaults. */
export function patchSiteLook(host: string, base: SiteLook, patch: Partial<SiteLook> | null): void {
  useReadingSites
    .getState()
    .update((sites) => setSiteLook(sites, host, patch ? { ...base, ...patch } : null, Date.now()))
}
