// Forca fork: keeps the site theme table the window sends, and answers each page's preload with
// its CSS at document start (fleet/plans/site-themes.md, LOCAL-340).
import { ipcMain, webContents } from 'electron'
import {
  EMPTY_SITE_THEME_TABLE,
  FLEET_SITE_THEME_CHANNELS,
  parseSiteThemeTable,
  siteThemeCssFor,
  type SiteThemeTable
} from '../../../shared/fleet/site-themes/site-theme-table'

let table: SiteThemeTable = EMPTY_SITE_THEME_TABLE

/** Tells every browser page to ask again; pages without the preload ignore it. */
function tellPages(): void {
  for (const contents of webContents.getAllWebContents()) {
    if (!contents.isDestroyed() && contents.getType() === 'webview') {
      contents.send(FLEET_SITE_THEME_CHANNELS.changed)
    }
  }
}

export function registerSiteThemeIpc(): void {
  ipcMain.removeAllListeners(FLEET_SITE_THEME_CHANNELS.table)
  ipcMain.on(FLEET_SITE_THEME_CHANNELS.table, (event, value: unknown) => {
    // Only Forca's own window sets the table, never a page.
    if (event.sender.getType() === 'webview') {
      return
    }
    table = parseSiteThemeTable(value)
    tellPages()
  })
  ipcMain.removeHandler(FLEET_SITE_THEME_CHANNELS.css)
  ipcMain.handle(FLEET_SITE_THEME_CHANNELS.css, (event, pageUrl: unknown): string => {
    if (typeof pageUrl !== 'string' || event.senderFrame !== event.sender.mainFrame) {
      return ''
    }
    return siteThemeCssFor(table, pageUrl)
  })
}
