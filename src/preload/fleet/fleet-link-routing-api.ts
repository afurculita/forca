// Forca fork: what the renderer's link router asks main to do (fleet/plans/link-routing.md).
import { ipcRenderer } from 'electron'
import {
  FLEET_LINK_ROUTING_CHANNELS,
  type FleetLinkRoutingApi
} from '../../shared/fleet/link-routing'

export const fleetLinkRoutingApi: FleetLinkRoutingApi = {
  openLinkWindow: (url) => ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.openLinkWindow, url),
  senderTitle: (arrivalId) =>
    ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.senderTitle, arrivalId),
  installedApps: () => ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.installedApps),
  slackTeams: () => ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.slackTeams),
  openAppLink: (url) => ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.openAppLink, url),
  expandShortLink: (url) => ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.expandShortLink, url),
  ciRun: (host, ownerRepo, runId) =>
    ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.ciRun, host, ownerRepo, runId),
  openInSystemBrowser: (url) =>
    ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.openInSystemBrowser, url),
  readArcRules: () => ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.readArcRules),
  signedInProfiles: (url, candidates) =>
    ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.signedInProfiles, url, candidates),
  meetingEvent: (url) => ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.meetingEvent, url),
  pageTitle: (url) => ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.pageTitle, url)
}
