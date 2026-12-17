// Forca fork: sends main the theme CSS for every site, so a page's preload puts it in at document
// start and the page never shows unthemed for a moment (fleet/plans/site-themes.md, LOCAL-340).
// A change of choice sends the table again; main tells the pages, and each swaps its CSS in place.
import type { SiteThemeTable } from '../../../../../shared/fleet/site-themes/site-theme-table'
import { useReadingPrefs } from '../reading-prefs'
import { useReadingSites } from '../reading-site-memory'
import type { ReadingSites } from '../reading-sites'
import { SITE_RECIPES } from './site-theme-recipes'
import { activeSiteTheme } from './site-theme-state'

/** The table for the person's choices: recipe sites they left alone use `recipes`. */
export function siteThemeTable(sites: ReadingSites, themesOn: boolean): SiteThemeTable {
  if (!themesOn) {
    return { sites: {}, recipes: {} }
  }
  const out: Record<string, string> = {}
  for (const [host, site] of Object.entries(sites)) {
    // A site with no theme choice and no look of its own is shown like any site it matches.
    if (site.theme === undefined && !site.look) {
      continue
    }
    const theme = activeSiteTheme(host, site, true)
    out[host] = theme ? theme.recipe.css(theme.look) : ''
  }
  const recipes: SiteThemeTable['recipes'] = {}
  for (const recipe of Object.values(SITE_RECIPES)) {
    // The general recipe is only ever on by choice, so it has no default entry.
    if (recipe.id !== 'general') {
      recipes[recipe.id] = recipe.css(recipe.defaults)
    }
  }
  return { sites: out, recipes }
}

let started = false

/** Starts sending the table, once for the window's life; later calls do nothing. */
export function ensureSiteThemeSync(): void {
  const api = window.api?.fleet?.siteThemes
  if (started || !api) {
    return
  }
  started = true
  let sent = ''
  const send = (): void => {
    const table = siteThemeTable(
      useReadingSites.getState().sites,
      useReadingPrefs.getState().themes
    )
    const text = JSON.stringify(table)
    if (text !== sent) {
      sent = text
      api.setTable(table)
    }
  }
  useReadingSites.subscribe(send)
  useReadingPrefs.subscribe(send)
  send()
}
