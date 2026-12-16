import { app, ipcMain } from 'electron'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArcRules } from '../../../shared/fleet/arc-link-rules'
import { FLEET_LINK_ROUTING_CHANNELS, type ArcRulesRead } from '../../../shared/fleet/link-routing'
import { isWebUrl, openLinkWindow } from './link-window'
import { openInSystemBrowser } from './system-browser'

/**
 * Forca fork (fleet/plans/link-routing.md, step 2): the actions the renderer's link router needs
 * from main. Only web addresses are accepted.
 */

async function readJson(path: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch {
    return null
  }
}

async function readArcRules(): Promise<ArcRulesRead> {
  if (process.platform !== 'darwin') {
    return { found: false }
  }
  // FORCA_ARC_DATA_DIR lets the e2e test read a made-up Arc folder instead of the real one.
  const folder = process.env.FORCA_ARC_DATA_DIR || join(app.getPath('appData'), 'Arc')
  const routing = await readJson(join(folder, 'StorableLinkRouting.json'))
  if (!routing) {
    return { found: false }
  }
  return parseArcRules(routing, await readJson(join(folder, 'StorableSidebar.json')))
}

export function registerLinkRoutingIpc(): void {
  ipcMain.handle(FLEET_LINK_ROUTING_CHANNELS.openLinkWindow, (_event, url: unknown) => {
    if (typeof url === 'string' && isWebUrl(url)) {
      openLinkWindow(url)
    }
  })
  ipcMain.handle(FLEET_LINK_ROUTING_CHANNELS.openInSystemBrowser, async (_event, url: unknown) => {
    if (typeof url === 'string' && isWebUrl(url)) {
      await openInSystemBrowser(url)
    }
  })
  ipcMain.handle(FLEET_LINK_ROUTING_CHANNELS.readArcRules, () => readArcRules())
}
