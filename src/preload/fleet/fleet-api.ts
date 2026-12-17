import { ipcRenderer, type IpcRendererEvent } from 'electron'
import {
  FLEET_LINK_CHANNELS,
  type FleetApi,
  type FleetLinkWindowState
} from '../../shared/fleet/link-window-types'
import { FORCA_ICON_CHANNELS } from '../../shared/fleet/forca-icon'
import { FLEET_FOCUS_CHANNELS } from '../../shared/fleet/focus/focus-notice'
import { CHAT_EXPORT_CHANNELS } from '../../shared/fleet/chat-export/chat-export-types'
import { CHAT_NAMING_CHANNELS } from '../../shared/fleet/chat-naming/chat-naming-style'
import {
  FLEET_BROWSER_CHANNELS,
  type FleetPrintedUrlEvent
} from '../../shared/fleet/browser-agent-links'
import { FORCA_BROWSER_PROFILE_CHANNELS } from '../../shared/fleet/browser-profiles'
import { FORCA_BROWSER_CONTAINER_CHANNELS } from '../../shared/fleet/browser-containers'
import {
  FLEET_CHAT_ROOM_CHANNELS,
  type FleetTabOwnerEvent
} from '../../shared/fleet/chat-rooms/tab-owner-ids'
import {
  TERMINAL_SEND_APPROVAL_CHANNELS,
  type TerminalSendApprovalRequest
} from '../../shared/fleet/tab-chat/terminal-send-approval'
import { FLEET_AGENT_WHEEL_CHANNELS } from '../../shared/fleet/browser-agent-wheel'
import { FLEET_PAGE_FREEZE_CHANNELS } from '../../shared/fleet/browser-page-freeze'
import { fleetAdblockApi } from './fleet-adblock-api'
import { FLEET_SPACE_SWIPE_CHANNELS } from '../../shared/fleet/spaces/space-swipe'
import { FLEET_SPACE_FOLDER_CHANNELS } from '../../shared/fleet/spaces/space-folders-ipc'
import {
  FLEET_SCREENSHOT_CHANNELS,
  type FleetScreenshotEvent
} from '../../shared/fleet/screenshot-suggest'
import { FLEET_TRACKER_CHANNELS } from '../../shared/fleet/trackers/task-change-ipc'
import { FLEET_LIVE_BUILD_CHANNELS, type FleetLiveBuildState } from '../../shared/fleet/live-build'
import { FLEET_DEV_SERVER_CHANNELS, type FleetPortClashEvent } from '../../shared/fleet/dev-server'
import { FLEET_STABLE_HOST_CHANNELS } from '../../shared/fleet/stable-hosts'
import { FLEET_APP_ROUTES_CHANNEL } from '../../shared/fleet/app-routes'
import { FLEET_APP_STATE_CHANNELS } from '../../shared/fleet/app-states'
import {
  FLEET_TAB_NETWORK_CHANNELS,
  type FleetTabNetworkEvent
} from '../../shared/fleet/tab-network'
import { tabRequestsApi } from './tab-requests-api'
import { screenSizesApi } from './screen-sizes-api'
import { otherBrowsersApi } from './other-browsers-api'
import { lighthouseApi } from './lighthouse-api'
import { publicLinkApi } from './public-link-api'
import { FLEET_PAGE_CHECK_CHANNELS } from '../../shared/fleet/page-check'
import {
  FLEET_PAGE_ERROR_CHANNELS,
  type FleetPageErrorCounts
} from '../../shared/fleet/page-errors'
import {
  FLEET_BUILD_STATUS_CHANNELS,
  type FleetBuildStatusEvent
} from '../../shared/fleet/build-status'
import {
  FLEET_ELEMENT_SOURCE_CHANNELS,
  type FleetElementSourcePickedEvent
} from '../../shared/fleet/element-source'
import { FLEET_LINK_ROUTING_CHANNELS, type LinkSender } from '../../shared/fleet/link-routing'
import type { HistorySwipeUpdate } from '../../shared/history-swipe/history-swipe-gesture'

const channels = FLEET_LINK_CHANNELS

export const fleetApi: FleetApi = {
  chatNaming: {
    get: () => ipcRenderer.invoke(CHAT_NAMING_CHANNELS.get),
    set: (config) => ipcRenderer.invoke(CHAT_NAMING_CHANNELS.set, config)
  },
  chatExport: {
    chooseFile: (args) => ipcRenderer.invoke(CHAT_EXPORT_CHANNELS.chooseFile, args),
    write: (token, content) => ipcRenderer.invoke(CHAT_EXPORT_CHANNELS.write, token, content)
  },
  browser: {
    onPrintedUrl: (listener) => {
      const handler = (_event: IpcRendererEvent, event: FleetPrintedUrlEvent): void =>
        listener(event)
      ipcRenderer.on(FLEET_BROWSER_CHANNELS.printedUrl, handler)
      return () => ipcRenderer.removeListener(FLEET_BROWSER_CHANNELS.printedUrl, handler)
    }
  },
  pageErrors: {
    list: () => ipcRenderer.invoke(FLEET_PAGE_ERROR_CHANNELS.list),
    failedRequests: (browserPageId) =>
      ipcRenderer.invoke(FLEET_PAGE_ERROR_CHANNELS.failedRequests, browserPageId),
    report: (browserPageId) => ipcRenderer.invoke(FLEET_PAGE_ERROR_CHANNELS.report, browserPageId),
    consoleErrors: (browserPageId) =>
      ipcRenderer.invoke(FLEET_PAGE_ERROR_CHANNELS.consoleErrors, browserPageId),
    onChanged: (listener) => {
      const handler = (_event: IpcRendererEvent, counts: FleetPageErrorCounts): void =>
        listener(counts)
      ipcRenderer.on(FLEET_PAGE_ERROR_CHANNELS.changed, handler)
      return () => ipcRenderer.removeListener(FLEET_PAGE_ERROR_CHANNELS.changed, handler)
    },
    check: {
      shot: (browserPageId, label) =>
        ipcRenderer.invoke(FLEET_PAGE_CHECK_CHANNELS.shot, browserPageId, label),
      check: (browserPageId) => ipcRenderer.invoke(FLEET_PAGE_CHECK_CHANNELS.check, browserPageId),
      fingerprint: (worktreePath) =>
        ipcRenderer.invoke(FLEET_PAGE_CHECK_CHANNELS.fingerprint, worktreePath)
    }
  },
  buildStatus: {
    follow: (browserPageId, hint) =>
      ipcRenderer.invoke(FLEET_BUILD_STATUS_CHANNELS.follow, browserPageId, hint),
    onChanged: (listener) => {
      const handler = (_event: IpcRendererEvent, event: FleetBuildStatusEvent): void =>
        listener(event)
      ipcRenderer.on(FLEET_BUILD_STATUS_CHANNELS.changed, handler)
      return () => ipcRenderer.removeListener(FLEET_BUILD_STATUS_CHANNELS.changed, handler)
    }
  },
  elementSource: {
    resolve: (worktreePath, file) =>
      ipcRenderer.invoke(FLEET_ELEMENT_SOURCE_CHANNELS.resolve, worktreePath, file),
    onPicked: (listener) => {
      const handler = (_event: IpcRendererEvent, event: FleetElementSourcePickedEvent): void =>
        listener(event)
      ipcRenderer.on(FLEET_ELEMENT_SOURCE_CHANNELS.picked, handler)
      return () => ipcRenderer.removeListener(FLEET_ELEMENT_SOURCE_CHANNELS.picked, handler)
    }
  },
  devServer: {
    info: (pid) => ipcRenderer.invoke(FLEET_DEV_SERVER_CHANNELS.info, pid),
    shellIdle: (ptyId) => ipcRenderer.invoke(FLEET_DEV_SERVER_CHANNELS.shellIdle, ptyId),
    hostIsThisMac: (host) => ipcRenderer.invoke(FLEET_DEV_SERVER_CHANNELS.hostIsThisMac, host),
    stableHost: (host) => ipcRenderer.invoke(FLEET_STABLE_HOST_CHANNELS.resolve, host),
    stableAddress: (worktreeId, scheme) =>
      ipcRenderer.invoke(FLEET_STABLE_HOST_CHANNELS.address, worktreeId, scheme),
    onPortClash: (listener) => {
      const handler = (_event: IpcRendererEvent, event: FleetPortClashEvent): void =>
        listener(event)
      ipcRenderer.on(FLEET_DEV_SERVER_CHANNELS.portClash, handler)
      return () => ipcRenderer.removeListener(FLEET_DEV_SERVER_CHANNELS.portClash, handler)
    },
    guess: (folder) => ipcRenderer.invoke(FLEET_DEV_SERVER_CHANNELS.guess, folder),
    lanAddress: () => ipcRenderer.invoke(FLEET_DEV_SERVER_CHANNELS.lanAddress),
    proxyRoute: (host, port) =>
      ipcRenderer.invoke(FLEET_DEV_SERVER_CHANNELS.proxyRoute, host, port),
    appRoutes: (folder, browserPageId) =>
      ipcRenderer.invoke(FLEET_APP_ROUTES_CHANNEL, folder, browserPageId),
    appStates: {
      list: (pageUrl) => ipcRenderer.invoke(FLEET_APP_STATE_CHANNELS.list, pageUrl),
      save: (browserPageId, name) =>
        ipcRenderer.invoke(FLEET_APP_STATE_CHANNELS.save, browserPageId, name),
      restore: (browserPageId, id) =>
        ipcRenderer.invoke(FLEET_APP_STATE_CHANNELS.restore, browserPageId, id),
      remove: (id) => ipcRenderer.invoke(FLEET_APP_STATE_CHANNELS.remove, id),
      reset: (browserPageId, keepCookies) =>
        ipcRenderer.invoke(FLEET_APP_STATE_CHANNELS.reset, browserPageId, keepCookies)
    },
    tabNetwork: {
      read: (browserPageId) => ipcRenderer.invoke(FLEET_TAB_NETWORK_CHANNELS.read, browserPageId),
      set: (browserPageId, change) =>
        ipcRenderer.invoke(FLEET_TAB_NETWORK_CHANNELS.set, browserPageId, change),
      onChanged: (listener) => {
        const handler = (_event: IpcRendererEvent, event: FleetTabNetworkEvent): void =>
          listener(event)
        ipcRenderer.on(FLEET_TAB_NETWORK_CHANNELS.changed, handler)
        return () => ipcRenderer.removeListener(FLEET_TAB_NETWORK_CHANNELS.changed, handler)
      },
      requests: tabRequestsApi,
      screenSizes: screenSizesApi
    },
    otherBrowsers: otherBrowsersApi,
    publicLink: publicLinkApi,
    lighthouse: lighthouseApi
  },
  tabChat: {
    onSendAsk: (listener) => {
      const handler = (_event: IpcRendererEvent, request: TerminalSendApprovalRequest): void =>
        listener(request)
      ipcRenderer.on(TERMINAL_SEND_APPROVAL_CHANNELS.ask, handler)
      return () => ipcRenderer.removeListener(TERMINAL_SEND_APPROVAL_CHANNELS.ask, handler)
    },
    onSendSettled: (listener) => {
      const handler = (_event: IpcRendererEvent, requestId: string): void => listener(requestId)
      ipcRenderer.on(TERMINAL_SEND_APPROVAL_CHANNELS.settled, handler)
      return () => ipcRenderer.removeListener(TERMINAL_SEND_APPROVAL_CHANNELS.settled, handler)
    },
    answerSend: (answer) => ipcRenderer.send(TERMINAL_SEND_APPROVAL_CHANNELS.answer, answer)
  },
  chatRooms: {
    onTabOwner: (listener) => {
      const handler = (_event: IpcRendererEvent, event: FleetTabOwnerEvent): void => listener(event)
      ipcRenderer.on(FLEET_CHAT_ROOM_CHANNELS.tabOwner, handler)
      return () => ipcRenderer.removeListener(FLEET_CHAT_ROOM_CHANNELS.tabOwner, handler)
    }
  },
  screenshots: {
    onScreenshot: (listener) => {
      const handler = (_event: IpcRendererEvent, event: FleetScreenshotEvent): void =>
        listener(event)
      ipcRenderer.on(FLEET_SCREENSHOT_CHANNELS.screenshot, handler)
      return () => ipcRenderer.removeListener(FLEET_SCREENSHOT_CHANNELS.screenshot, handler)
    }
  },
  trackers: {
    onTasksChanged: (listener) => {
      const handler = (): void => listener()
      ipcRenderer.on(FLEET_TRACKER_CHANNELS.tasksChanged, handler)
      return () => ipcRenderer.removeListener(FLEET_TRACKER_CHANNELS.tasksChanged, handler)
    }
  },
  liveBuild: {
    state: () => ipcRenderer.invoke(FLEET_LIVE_BUILD_CHANNELS.state),
    onChange: (listener) => {
      const handler = (_event: IpcRendererEvent, state: FleetLiveBuildState): void =>
        listener(state)
      ipcRenderer.on(FLEET_LIVE_BUILD_CHANNELS.changed, handler)
      return () => ipcRenderer.removeListener(FLEET_LIVE_BUILD_CHANNELS.changed, handler)
    },
    restart: () => ipcRenderer.invoke(FLEET_LIVE_BUILD_CHANNELS.restart)
  },
  focus: {
    notifyEnded: (notice) => ipcRenderer.invoke(FLEET_FOCUS_CHANNELS.notifyEnded, notice)
  },
  agentWheel: {
    set: (browserPageId, held) =>
      ipcRenderer.invoke(FLEET_AGENT_WHEEL_CHANNELS.set, browserPageId, held)
  },
  pageFreeze: {
    setKeptLoaded: (browserPageIds) =>
      ipcRenderer.send(FLEET_PAGE_FREEZE_CHANNELS.setKeptLoaded, browserPageIds)
  },
  adblock: fleetAdblockApi,
  spaces: {
    onSwipe: (listener) => {
      const handler = (_event: IpcRendererEvent, update: HistorySwipeUpdate): void =>
        listener(update)
      ipcRenderer.on(FLEET_SPACE_SWIPE_CHANNELS.swipe, handler)
      return () => ipcRenderer.removeListener(FLEET_SPACE_SWIPE_CHANNELS.swipe, handler)
    },
    foldersParent: () => ipcRenderer.invoke(FLEET_SPACE_FOLDER_CHANNELS.foldersParent),
    gitInit: (path) => ipcRenderer.invoke(FLEET_SPACE_FOLDER_CHANNELS.gitInit, path),
    setLinkHandler: (mode) => ipcRenderer.invoke(FLEET_SPACE_FOLDER_CHANNELS.linkHandler, mode),
    onOpenLink: (listener) => {
      const handler = (_event: IpcRendererEvent, url: string, sender?: LinkSender | null): void =>
        listener(url, sender ?? null)
      ipcRenderer.on(FLEET_SPACE_FOLDER_CHANNELS.openLink, handler)
      return () => ipcRenderer.removeListener(FLEET_SPACE_FOLDER_CHANNELS.openLink, handler)
    }
  },
  browserProfiles: {
    listSites: (profileId) =>
      ipcRenderer.invoke(FORCA_BROWSER_PROFILE_CHANNELS.listSites, profileId),
    copySignIns: (args) => ipcRenderer.invoke(FORCA_BROWSER_PROFILE_CHANNELS.copySignIns, args)
  },
  browserContainers: {
    list: () => ipcRenderer.invoke(FORCA_BROWSER_CONTAINER_CHANNELS.list),
    create: (parentProfileId, look) =>
      ipcRenderer.invoke(FORCA_BROWSER_CONTAINER_CHANNELS.create, parentProfileId, look),
    update: (id, look) => ipcRenderer.invoke(FORCA_BROWSER_CONTAINER_CHANNELS.update, id, look),
    remove: (id) => ipcRenderer.invoke(FORCA_BROWSER_CONTAINER_CHANNELS.remove, id),
    clearData: (id) => ipcRenderer.invoke(FORCA_BROWSER_CONTAINER_CHANNELS.clearData, id),
    onChanged: (listener) => {
      const handler = (): void => listener()
      ipcRenderer.on(FORCA_BROWSER_CONTAINER_CHANNELS.changed, handler)
      return () => ipcRenderer.removeListener(FORCA_BROWSER_CONTAINER_CHANNELS.changed, handler)
    }
  },
  icon: {
    getDesign: () => ipcRenderer.invoke(FORCA_ICON_CHANNELS.getDesign),
    apply: (design, png) => ipcRenderer.invoke(FORCA_ICON_CHANNELS.apply, design, png)
  },
  link: {
    getState: () => ipcRenderer.invoke(channels.getState),
    onState: (listener) => {
      const handler = (_event: IpcRendererEvent, state: FleetLinkWindowState): void =>
        listener(state)
      ipcRenderer.on(channels.state, handler)
      return () => ipcRenderer.removeListener(channels.state, handler)
    },
    listWorkspaces: () => ipcRenderer.invoke(channels.listWorkspaces),
    send: (workspaceId) => ipcRenderer.invoke(channels.send, workspaceId),
    openInSystemBrowser: () => ipcRenderer.invoke(channels.openInSystemBrowser),
    copyUrl: () => ipcRenderer.invoke(channels.copyUrl),
    setPickerOpen: (open) => ipcRenderer.invoke(channels.setPickerOpen, open),
    goBack: () => ipcRenderer.invoke(channels.goBack),
    goForward: () => ipcRenderer.invoke(channels.goForward),
    reload: () => ipcRenderer.invoke(channels.reload),
    close: () => ipcRenderer.invoke(channels.close)
  },
  linkRouting: {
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
    readArcRules: () => ipcRenderer.invoke(FLEET_LINK_ROUTING_CHANNELS.readArcRules)
  }
}
