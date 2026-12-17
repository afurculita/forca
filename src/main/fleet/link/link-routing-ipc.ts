import { app, ipcMain } from 'electron'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArcRules } from '../../../shared/fleet/arc-link-rules'
import {
  FLEET_LINK_ROUTING_CHANNELS,
  type ArcRulesRead,
  type LinkProfileCandidate
} from '../../../shared/fleet/link-routing'
import { expandShortLink, installedLinkApps, openAppLink, readSlackTeams } from './link-apps'
import { readCiRun } from './link-ci-run'
import { findMeetingEvent } from './link-meeting'
import { readPageTitle } from './link-page-title'
import { signedInProfiles } from './link-profiles'
import { linkSenderTitle } from './link-sender'
import { isWebUrl, openLinkWindow } from './link-window'
import { openInSystemBrowser } from './system-browser'

/**
 * Forca fork (fleet/plans/link-routing.md, steps 2–7): the actions the renderer's link router needs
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
  ipcMain.handle(FLEET_LINK_ROUTING_CHANNELS.senderTitle, (_event, arrivalId: unknown) =>
    typeof arrivalId === 'string' ? linkSenderTitle(arrivalId) : null
  )
  ipcMain.handle(FLEET_LINK_ROUTING_CHANNELS.installedApps, () => installedLinkApps())
  ipcMain.handle(FLEET_LINK_ROUTING_CHANNELS.slackTeams, () => readSlackTeams())
  ipcMain.handle(FLEET_LINK_ROUTING_CHANNELS.openAppLink, (_event, url: unknown) =>
    typeof url === 'string' ? openAppLink(url) : false
  )
  ipcMain.handle(
    FLEET_LINK_ROUTING_CHANNELS.ciRun,
    (_event, host: unknown, ownerRepo: unknown, runId: unknown) =>
      typeof host === 'string' && typeof ownerRepo === 'string' && typeof runId === 'string'
        ? readCiRun(host, ownerRepo, runId)
        : null
  )
  ipcMain.handle(FLEET_LINK_ROUTING_CHANNELS.expandShortLink, (_event, url: unknown) =>
    typeof url === 'string' && isWebUrl(url) ? expandShortLink(url) : url
  )
  ipcMain.handle(
    FLEET_LINK_ROUTING_CHANNELS.signedInProfiles,
    (_event, url: unknown, candidates: unknown) =>
      typeof url === 'string' && Array.isArray(candidates)
        ? signedInProfiles(url, candidates.filter(isCandidate))
        : []
  )
  ipcMain.handle(FLEET_LINK_ROUTING_CHANNELS.meetingEvent, (_event, url: unknown) =>
    typeof url === 'string' ? findMeetingEvent(url) : null
  )
  ipcMain.handle(FLEET_LINK_ROUTING_CHANNELS.pageTitle, (_event, url: unknown) =>
    typeof url === 'string' && isWebUrl(url) ? readPageTitle(url) : null
  )
}

function isCandidate(value: unknown): value is LinkProfileCandidate {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'partition' in value &&
    typeof value.partition === 'string'
  )
}
