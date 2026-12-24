import { registerChatExportIpc } from './chat-export/chat-export-ipc'
import { registerChatNamingIpc } from './chat-naming/chat-naming-ipc'
import { installFleetPrintedUrlWindows } from './browser/printed-url-windows'
import { registerBrowserProfileCookieIpc } from './browser/profile-cookie-ipc'
import { registerBrowserContainerIpc } from './browser/containers/container-ipc'
import { registerAgentWheelIpc } from './browser/agent-wheel-hold'
import { registerPageFreezeIpc } from './browser/page-freeze-ipc'
import { installSitePreconnect } from './browser/site-speed/site-preconnect'
import { registerDevServerInfoIpc } from './browser/dev-server-info'
import { installPageErrorWatch } from './browser/page-errors'
import { registerAdblock } from './adblock/adblock-ipc'
import { registerSiteThemeIpc } from './site-themes/site-theme-ipc'
import { installElementSourceWatch } from './browser/element-source'
import { installFleetTabOwnerWindows } from './chat-rooms/tab-owner-windows'
import { installTerminalSendApprovalWindows } from './tab-chat/terminal-send-approval-windows'
import { installFleetTasksChangedWindows } from './trackers/task-change-windows'
import { registerForcaIconIpc } from './icon/forca-icon-ipc'
import { askOnceToBecomeDefaultBrowser } from './link/default-browser'
import { registerLinkWindowIpc } from './link/link-ipc'
import { registerLinkRoutingIpc } from './link/link-routing-ipc'
import { registerSpaceFoldersIpc } from './spaces/space-folders-ipc'
import { registerForcaUrlIpc } from './forca-url/forca-url-open'
import { registerTrayDigestIpc } from './tray/tray-digest-ipc'
import { outsideLinkModeKnown } from './link/outside-link-route'
import { installAgentSandboxDenials } from './agent-sandbox/agent-sandbox-denials'
import { installCallsWatcher } from './calls/calls-watcher'
import { installScreenshotWatcher } from './screenshot-suggest/screenshot-watcher'
import { installFleetLiveBuildWatch } from './live-build/live-build-watch'
import { registerFocusNoticeIpc } from './focus/focus-notice-ipc'
import { registerFocusBlocksIpc } from './focus/focus-blocks-ipc'
import { registerMiniPlayerIpc } from './mini-player/mini-player-window'
import { registerWebkitTabs } from './webkit/webkit-tabs'
import { registerRelayServerIpc } from './relay-server/relay-server-ipc'

/** The fork's after-ready setup, loaded by installFleet once the app is ready. */
export function installFleetWhenReady(): void {
  installFleetPrintedUrlWindows()
  installFleetTabOwnerWindows()
  installTerminalSendApprovalWindows()
  installFleetTasksChangedWindows()
  registerLinkWindowIpc()
  registerLinkRoutingIpc()
  registerSpaceFoldersIpc(outsideLinkModeKnown)
  registerForcaUrlIpc()
  registerTrayDigestIpc()
  registerForcaIconIpc()
  registerChatNamingIpc()
  registerChatExportIpc()
  registerBrowserProfileCookieIpc()
  registerBrowserContainerIpc()
  registerAgentWheelIpc()
  registerPageFreezeIpc()
  installSitePreconnect()
  registerDevServerInfoIpc()
  installPageErrorWatch()
  // Ads and trackers blocked with Brave's engine (fleet/plans/adblock.md).
  registerAdblock()
  registerSiteThemeIpc()
  // Option+click an element on a local page to open its source (LOCAL-267).
  installElementSourceWatch()
  installAgentSandboxDenials()
  installScreenshotWatcher()
  // New Krisp call transcripts go into the calls store (fleet/plans/calls.md).
  installCallsWatcher()
  // A build that updates on save offers a reload or restart (fleet/live.sh --build).
  installFleetLiveBuildWatch()
  // The "focus time is up" notice while Forca is in the background (fleet/plans/focus-tools.md).
  registerFocusNoticeIpc()
  // Sites a focus rule blocks right now (fleet/plans/focus-tools.md, step 2).
  registerFocusBlocksIpc()
  // The mini player over all apps (fleet/plans/media-player.md, step 4).
  registerMiniPlayerIpc()
  // Streaming sites play in Apple's WebKit view (fleet/plans/essential-sites.md, step 9).
  registerWebkitTabs()
  // Settings → Mobile: Relay through Orca's servers or our own (LOCAL-349).
  registerRelayServerIpc()
  void askOnceToBecomeDefaultBrowser()
}
