import type { ChatExportApi } from './chat-export/chat-export-types'
import type { ChatNamingApi } from './chat-naming/chat-naming-style'
import type { ForcaBrowserProfilesApi } from './browser-profiles'
import type { ForcaBrowserContainersApi } from './browser-containers'
import type { ForcaIconApi } from './forca-icon'
import type { FleetBrowserApi } from './browser-agent-links'
import type { FleetChatRoomsApi } from './chat-rooms/tab-owner-ids'
import type { FleetTabChatApi } from './tab-chat/terminal-send-approval'
import type { FleetAgentWheelApi } from './browser-agent-wheel'
import type { FleetPageFreezeApi } from './browser-page-freeze'
import type { FleetSiteSpeedApi } from './site-speed/site-speed'
import type { FleetAdblockApi } from './adblock/adblock-types'
import type { FleetForcaUrlApi } from './forca-url/forca-url-ipc'
import type { FleetTrayApi } from './tray/tray-digest'
import type { FleetSiteThemesApi } from './site-themes/site-theme-table'
import type { FleetSpacesApi } from './spaces/space-swipe'
import type { FleetScreenshotsApi } from './screenshot-suggest'
import type { FleetTrackersApi } from './trackers/task-change-ipc'
import type { FleetLiveBuildApi } from './live-build'
import type { FleetFocusApi } from './focus/focus-notice'
import type { FleetCallsApi } from './calls/calls-config'
import type { FleetMiniPlayerApi } from './mini-player/mini-player'
import type { FleetWebkitApi } from './webkit/webkit-tabs'
import type { FleetDevServerApi } from './dev-server'
import type { FleetPageErrorsApi } from './page-errors'
import type { FleetBuildStatusApi } from './build-status'
import type { FleetElementSourceApi } from './element-source'
import type { FleetLinkRoutingApi } from './link-routing'
import type { FleetRelayServerApi } from './relay-server'

/** A workspace the link window can send a page to, in sidebar tree order. */
export type FleetLinkWorkspace = {
  id: string
  parentId: string | null
  name: string
  projectName: string
  /** The project's badge colour, so a workspace reads the same as in the sidebar. */
  color: string
  isPinned: boolean
}

export type FleetLinkPageState = {
  url: string
  title: string
  host: string
  isLoading: boolean
  canGoBack: boolean
  canGoForward: boolean
}

export type FleetLinkWindowState = {
  page: FleetLinkPageState
  /** The workspace "Open in" sends to: the last one used, or none yet. */
  target: FleetLinkWorkspace | null
  /** Name of the browser that was the default before Forca; null when unknown. */
  systemBrowserName: string | null
  pickerOpen: boolean
  /** A still of the page, shown behind the picker while the live page is hidden. */
  pageSnapshot: string | null
}

export type FleetLinkSendResult = { ok: true } | { ok: false; message: string }

export type FleetLinkApi = {
  getState: () => Promise<FleetLinkWindowState>
  onState: (listener: (state: FleetLinkWindowState) => void) => () => void
  listWorkspaces: () => Promise<FleetLinkWorkspace[]>
  send: (workspaceId?: string) => Promise<FleetLinkSendResult>
  openInSystemBrowser: () => Promise<void>
  copyUrl: () => Promise<void>
  setPickerOpen: (open: boolean) => Promise<void>
  goBack: () => Promise<void>
  goForward: () => Promise<void>
  reload: () => Promise<void>
  close: () => Promise<void>
}

export type FleetApi = {
  link: FleetLinkApi
  icon: ForcaIconApi
  chatNaming: ChatNamingApi
  chatExport: ChatExportApi
  browser: FleetBrowserApi
  browserProfiles: ForcaBrowserProfilesApi
  browserContainers: ForcaBrowserContainersApi
  chatRooms: FleetChatRoomsApi
  tabChat: FleetTabChatApi
  devServer: FleetDevServerApi
  pageErrors: FleetPageErrorsApi
  buildStatus: FleetBuildStatusApi
  elementSource: FleetElementSourceApi
  spaces: FleetSpacesApi
  agentWheel: FleetAgentWheelApi
  pageFreeze: FleetPageFreezeApi
  siteSpeed: FleetSiteSpeedApi
  adblock: FleetAdblockApi
  siteThemes: FleetSiteThemesApi
  screenshots: FleetScreenshotsApi
  trackers: FleetTrackersApi
  liveBuild: FleetLiveBuildApi
  focus: FleetFocusApi
  calls: FleetCallsApi
  miniPlayer: FleetMiniPlayerApi
  webkit: FleetWebkitApi
  linkRouting: FleetLinkRoutingApi
  relayServer: FleetRelayServerApi
  forcaUrl: FleetForcaUrlApi
  tray: FleetTrayApi
}

export const FLEET_LINK_CHANNELS = {
  getState: 'fleet:link:getState',
  state: 'fleet:link:state',
  listWorkspaces: 'fleet:link:listWorkspaces',
  send: 'fleet:link:send',
  openInSystemBrowser: 'fleet:link:openInSystemBrowser',
  copyUrl: 'fleet:link:copyUrl',
  setPickerOpen: 'fleet:link:setPickerOpen',
  goBack: 'fleet:link:goBack',
  goForward: 'fleet:link:goForward',
  reload: 'fleet:link:reload',
  close: 'fleet:link:close'
} as const
