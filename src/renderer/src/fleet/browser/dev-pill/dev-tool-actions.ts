// Forca fork (fleet/plans/dev-pill.md, steps 3 and 4): runs one dev tool without the panel, for
// the pill's hover row and ⌘K. Each does what the tool's tile in the panel does.
import { toast } from 'sonner'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { copyDevServerAddress, restartDevServer } from '../dev-badge/dev-badge-actions'
import { toggleServerLog } from '../server-log/server-log-state'
import { openScreenSizes } from '../screen-sizes/screen-sizes-actions'
import { openTabRequests } from '../tab-network/tab-requests-store'
import { openTabFakes } from '../tab-network/TabFakesDialog'
import { openTabApiRoutes } from '../tab-network/TabApiRoutesDialog'
import { openTabHeaders } from '../tab-network/TabHeadersDialog'
import { useTwoUsersPrompt } from '../app-states/two-users-actions'
import { askResetSite } from '../app-states/ResetSiteDialog'
import { openLighthouse } from '../lighthouse/lighthouse-store'
import { usePhoneQrPrompt } from '../phone-qr/phone-qr-store'
import { usePublicLinks } from '../public-link/public-link-store'
import { copyAddress } from '../new-tab/new-tab-open'
import { requestDevPanel } from './dev-panel-requests'
import { devToolFacts, devToolWorks, type DevToolFacts, type DevToolId } from './dev-tools-model'
import type { ServerTerminal } from './use-server-terminal'

/** The page a tool works on, and the local server that answers it (if any). */
export type DevToolContext = {
  url: string
  browserTabId: string
  browserPageId: string
  worktreeId: string
  port: WorkspacePort | null
  ports: readonly WorkspacePort[] | undefined
  /** The server's tool label, e.g. `vite`. */
  kind: string
  restartPtyId: string | null
  /** Forca may stop the server. */
  canStop: boolean
  /** The Forca terminal the server runs in. */
  terminal: ServerTerminal | null
}

export function devToolFactsOf(ctx: DevToolContext): DevToolFacts {
  return devToolFacts({ ...ctx, hasTerminal: ctx.terminal !== null })
}

export function restartServer(port: WorkspacePort, ptyId: string): void {
  if (!port.pid) {
    return
  }
  void restartDevServer({ ptyId, pid: port.pid, port: port.port }).then((result) => {
    if (!result.ok) {
      toast.error(result.reason)
    }
  })
}

function protocolOf(port: WorkspacePort): 'http' | 'https' {
  return port.protocol === 'https' ? 'https' : 'http'
}

/** Runs the tool when it works on this page; does nothing otherwise. */
export function runDevTool(id: DevToolId, ctx: DevToolContext): void {
  const { port, browserPageId, url } = ctx
  if (!devToolWorks(id, devToolFactsOf(ctx))) {
    return
  }
  switch (id) {
    case 'log':
      toggleServerLog(ctx.browserTabId)
      return
    case 'sizes':
      openScreenSizes(browserPageId)
      return
    case 'requests':
      openTabRequests(browserPageId)
      return
    case 'fakes':
      openTabFakes(browserPageId)
      return
    case 'api':
      openTabApiRoutes(browserPageId)
      return
    case 'headers':
      openTabHeaders(browserPageId)
      return
    // These live in a submenu of the panel: open the panel at that tile.
    case 'routes':
      requestDevPanel(browserPageId, 'go to route')
      return
    case 'states':
      requestDevPanel(browserPageId, 'app states')
      return
    case 'open-in':
      requestDevPanel(browserPageId, 'open in')
      return
    case 'stable':
      requestDevPanel(browserPageId, 'stable')
      return
    case 'two-users':
      useTwoUsersPrompt.getState().ask({
        worktreeId: ctx.worktreeId,
        browserTabId: ctx.browserTabId,
        pageUrl: url
      })
      return
    case 'reset':
      askResetSite({ browserPageId, pageUrl: url })
      return
    case 'lighthouse':
      openLighthouse(browserPageId, ctx.worktreeId, url)
      return
    case 'restart':
      if (port && ctx.restartPtyId) {
        restartServer(port, ctx.restartPtyId)
      }
      return
    case 'phone':
      if (port) {
        askPhone(ctx, port)
      }
      return
    case 'public':
      if (port) {
        sharePublicLink(browserPageId, port)
      }
      return
    case 'copy':
      if (port) {
        copyDevServerAddress(port)
      }
  }
}

function askPhone(ctx: DevToolContext, port: WorkspacePort): void {
  usePhoneQrPrompt.getState().ask({
    browserPageId: ctx.browserPageId,
    pageUrl: ctx.url,
    port: port.port,
    protocol: protocolOf(port),
    bindHosts: (ctx.ports ?? [port])
      .filter((entry) => entry.port === port.port)
      .map((entry) => entry.bindHost),
    kind: ctx.kind
  })
}

/** A running link is copied; otherwise the confirm dialog opens. */
function sharePublicLink(browserPageId: string, port: WorkspacePort): void {
  const links = usePublicLinks.getState()
  const running = links.links[port.port]?.url
  if (running) {
    copyAddress(running)
  } else {
    links.ask({ browserPageId, port: port.port, protocol: protocolOf(port) })
  }
}
