import { app } from 'electron'
import { registerChatExportIpc } from './chat-export/chat-export-ipc'
import { registerChatNamingIpc } from './chat-naming/chat-naming-ipc'
import { installFleetPrintedUrlWindows } from './browser/printed-url-windows'
import { registerBrowserProfileCookieIpc } from './browser/profile-cookie-ipc'
import { registerBrowserContainerIpc } from './browser/containers/container-ipc'
import { registerAgentWheelIpc } from './browser/agent-wheel-hold'
import { registerPageFreezeIpc } from './browser/page-freeze-ipc'
import { registerDevServerInfoIpc } from './browser/dev-server-info'
import { installPageErrorWatch } from './browser/page-errors'
import { registerAdblock } from './adblock/adblock-ipc'
import { installElementSourceWatch } from './browser/element-source'
import { installFleetTabOwnerWindows } from './chat-rooms/tab-owner-windows'
import { installTerminalSendApprovalWindows } from './tab-chat/terminal-send-approval-windows'
import { installFleetTasksChangedWindows } from './trackers/task-change-windows'
import { registerForcaIconIpc } from './icon/forca-icon-ipc'
import { setFleetKeybindingsReloader } from './keybindings/fleet-keybindings-port'
import { reloadFleetKeybindings } from './keybindings/fleet-keybindings-reload'
import { askOnceToBecomeDefaultBrowser } from './link/default-browser'
import { registerLinkWindowIpc } from './link/link-ipc'
import { registerLinkRoutingIpc } from './link/link-routing-ipc'
import { isWebUrl } from './link/link-window'
import { outsideLinkModeKnown, routeOutsideLink } from './link/outside-link-route'
import { registerSpaceFoldersIpc } from './spaces/space-folders-ipc'
import { configureNodeToolchain } from './node-toolchain/node-toolchain-install'
import { installAgentSandboxDenials } from './agent-sandbox/agent-sandbox-denials'
import { installScreenshotWatcher } from './screenshot-suggest/screenshot-watcher'
import { installFleetLiveBuildWatch } from './live-build/live-build-watch'
import { registerFocusNoticeIpc } from './focus/focus-notice-ipc'
import { setHiddenVideoReader } from './video/video-hidden-port'
import { readVideoHidden } from './video/video-hidden-reader'

/**
 * Forca fork entry point, called once from `src/main/index.ts` before `app.whenReady`.
 * Fork features hook in here so upstream files carry a single line.
 */
export function installFleet(): void {
  // MCP servers started with npx work on a computer with no Node of its own.
  configureNodeToolchain(app.getPath('userData'))
  // `orca keybindings reload` reaches the shortcuts through this, so the runtime never loads Electron.
  setFleetKeybindingsReloader(reloadFleetKeybindings)
  // The ⌥-hover card and playlist summary read videos in hidden windows (fleet/plans/youtube.md).
  setHiddenVideoReader(readVideoHidden)
  // Links that arrive while the app starts wait for it to be ready.
  const pendingLinks: string[] = []
  // Upstream's own listener ignores http(s), so this one claims them.
  app.on('open-url', (event, url) => {
    if (!isWebUrl(url)) {
      return
    }
    event.preventDefault()
    if (app.isReady()) {
      void routeOutsideLink(url)
    } else {
      pendingLinks.push(url)
    }
  })
  void app.whenReady().then(() => {
    installFleetPrintedUrlWindows()
    installFleetTabOwnerWindows()
    installTerminalSendApprovalWindows()
    installFleetTasksChangedWindows()
    registerLinkWindowIpc()
    registerLinkRoutingIpc()
    registerSpaceFoldersIpc(outsideLinkModeKnown)
    registerForcaIconIpc()
    registerChatNamingIpc()
    registerChatExportIpc()
    registerBrowserProfileCookieIpc()
    registerBrowserContainerIpc()
    registerAgentWheelIpc()
    registerPageFreezeIpc()
    registerDevServerInfoIpc()
    installPageErrorWatch()
    // Ads and trackers blocked with Brave's engine (fleet/plans/adblock.md).
    registerAdblock()
    // Option+click an element on a local page to open its source (LOCAL-267).
    installElementSourceWatch()
    installAgentSandboxDenials()
    installScreenshotWatcher()
    // A build that updates on save offers a reload or restart (fleet/live.sh --build).
    installFleetLiveBuildWatch()
    // The "focus time is up" notice while Forca is in the background (fleet/plans/focus-tools.md).
    registerFocusNoticeIpc()
    for (const url of pendingLinks.splice(0)) {
      void routeOutsideLink(url)
    }
    void askOnceToBecomeDefaultBrowser()
  })
}
