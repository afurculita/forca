import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, PanelBottom, RotateCw, Square, SquareTerminal } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { revealTerminalPane } from '@/lib/workspace/activation/reveal-terminal-pane'
import { workspacePortScanKeyForTarget } from '@/lib/workspace-ports/workspace-port-scan-requests'
import { scanLocalPortsNow } from '../port-clash/port-clash-actions'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import type { FleetDevServerInfo } from '../../../../../shared/fleet/dev-server'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { agentForTerminal } from '../new-tab/agent-links-model'
import {
  findTerminalTab,
  formatUptime,
  localAddressKey,
  prettyLaunchCommand,
  serverKindLabel
} from './dev-badge-model'
import { rememberDevServer } from './dev-server-memory'
import { useServingPort } from './use-serving-port'
import { ProxyNote } from './ProxyNote'
import { setServerLogView, useServerLogView } from '../server-log/server-log-state'
import {
  canRestartFromBadge,
  canStopFromBadge,
  copyDevServerAddress,
  restartDevServer,
  stopDevServer
} from './dev-badge-actions'
import { useStableHostServer } from '../stable-hosts/use-stable-host-server'
import { PageCheckMenuItem } from '../page-check/PageCheckMenuItem'
import { AppRoutesSubmenu } from '../app-routes/AppRoutesSubmenu'
import { AppRouteDialog } from '../app-routes/AppRouteDialog'
import { AppStatesSubmenu } from '../app-states/AppStatesSubmenu'
import { SaveAppStateDialog } from '../app-states/SaveAppStateDialog'
import { TwoUsersDialog, TwoUsersMenuItem } from '../app-states/TwoUsersDialog'
import { ResetSiteDialog, ResetSiteMenuItem } from '../app-states/ResetSiteDialog'
import { StableHostStoppedBadge } from '../stable-hosts/StableHostStoppedBadge'
import { StableAddressCopyItems } from '../stable-hosts/StableAddressCopyItems'
import { PhoneQrDialog, PhoneQrMenuItem } from '../phone-qr/PhoneQrDialog'
import { PublicLinkChip, PublicLinkMenuItem } from '../public-link/PublicLinkChip'
import { PublicLinkDialog } from '../public-link/PublicLinkDialog'
import { LighthouseDialog, LighthouseMenuItem } from '../lighthouse/LighthouseDialog'
import { buildWatchHint } from '../../../../../shared/fleet/build-status'
import { useBuildStatus } from '../build-status/build-status-store'
import {
  BuildStatusLight,
  BuildStatusMenuItems,
  buildStatusSummary
} from '../build-status/BuildStatusLight'

const LOCAL_TARGET: RuntimeClientTarget = { kind: 'local' }
const LOCAL_SCAN_KEY = workspacePortScanKeyForTarget(LOCAL_TARGET)

type ReadInfo = FleetDevServerInfo & { uptimeMs: number | null }

/** Uptime is worked out here, when the info arrives, so the badge never reads the clock while drawing. */
async function readInfo(pid: number | undefined): Promise<ReadInfo | null> {
  const api = window.api.fleet?.devServer
  const info = pid && api ? await api.info(pid) : null
  if (!info) {
    return null
  }
  return { ...info, uptimeMs: info.startedAt === null ? null : Date.now() - info.startedAt }
}

/**
 * Forca fork (LOCAL-255): on a page served from this Mac, shows `:3000 · vite` in the address bar.
 * Its menu names the workspace that runs the server and how long it has run, and can open its
 * terminal, show its log under the page (LOCAL-264), restart it, stop it, or copy its address.
 * Its light shows the build state the server's live-reload socket reports (LOCAL-263).
 */
export function DevServerBadge({
  url,
  browserTabId,
  browserPageId,
  worktreeId
}: {
  url: string
  browserTabId: string
  browserPageId: string
  worktreeId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  const logView = useServerLogView(browserTabId)
  const ports = useAppStoreKey('workspacePortScansByKey', (scans) => scans[LOCAL_SCAN_KEY]?.ports)
  // A page behind a local nginx or Caddy shows the app server the proxy forwards to.
  const served = useServingPort(url, ports)
  // A `*.forca.localhost` page is served through Forca's proxy: show the server behind it (LOCAL-258).
  const stableHost = useStableHostServer(url, ports)
  const port = served.port ?? stableHost.port
  const via = served.port ? served.via : null
  const pid = port?.pid
  // Tagged with its pid, so a new server never shows the old one's facts.
  const [read, setRead] = useState<{ pid: number; info: ReadInfo } | null>(null)
  const info = read && read.pid === pid ? read.info : null
  const [open, setOpen] = useState(false)

  // A server started a moment ago is not in the 30-second scan yet: look once for this address.
  const scannedFor = useRef<string | null>(null)
  const address = localAddressKey(url)
  useEffect(() => {
    if (port || !address || scannedFor.current === address) {
      return
    }
    scannedFor.current = address
    void scanLocalPortsNow()
  }, [port, address])

  // Read again after every port scan: one read can come back empty (a slow `ps` while the app
  // starts), and a later one fills in the terminal and command. A failed read keeps the last one.
  useEffect(() => {
    if (!pid) {
      return
    }
    let cancelled = false
    void readInfo(pid).then((next) => {
      if (!cancelled && next) {
        setRead({ pid, info: next })
      }
    })
    return () => {
      cancelled = true
    }
  }, [pid, ports])

  // Remember what runs here, so the page can offer to start it again once it stops (LOCAL-256).
  useEffect(() => {
    if (!port || port.kind !== 'workspace' || !info?.launchCommand) {
      return
    }
    rememberDevServer({
      port: port.port,
      worktreeId: info.ptyWorktreeId ?? port.owner.worktreeId,
      worktreeName: port.owner.displayName,
      kind: serverKindLabel(info.commandLine, port.processName),
      command: prettyLaunchCommand(info.launchCommand),
      cwd: info.launchCwd,
      ptyId: info.ptyId
    })
  }, [port, info])

  // Uptime and terminal are read again when the menu opens, so they are never stale there.
  useEffect(() => {
    if (!open || !pid) {
      return
    }
    let cancelled = false
    void readInfo(pid).then((next) => {
      if (!cancelled && next) {
        setRead({ pid, info: next })
      }
    })
    return () => {
      cancelled = true
    }
  }, [open, pid])

  const ptyId = info?.ptyId ?? null
  const ptyWorktreeId = info?.ptyWorktreeId ?? null
  // A string, not an object: a new object on every store change would re-render forever.
  const terminalKey = useAppStoreFields(['ptyIdsByTabId', 'tabsByWorktree'], (state) => {
    const found =
      ptyId && ptyWorktreeId
        ? findTerminalTab(ptyId, ptyWorktreeId, state.ptyIdsByTabId, state.tabsByWorktree)
        : null
    return found ? found.tabId : null
  })
  const terminal = useMemo(
    () => (terminalKey && ptyWorktreeId ? { worktreeId: ptyWorktreeId, tabId: terminalKey } : null),
    [terminalKey, ptyWorktreeId]
  )
  const terminalAgent = useAppStoreFields(['ptyIdsByTabId', 'agentStatusByPaneKey'], (state) =>
    ptyId
      ? agentForTerminal({
          ptyId,
          ptyIdsByTabId: state.ptyIdsByTabId,
          statuses: state.agentStatusByPaneKey.values()
        })
      : null
  )

  const buildHint = buildWatchHint(
    serverKindLabel(info?.commandLine, port?.processName),
    info?.commandLine
  )
  const buildStatus = useBuildStatus(port ? browserPageId : null, buildHint)

  if (!port) {
    return stableHost.stopped ? (
      <StableHostStoppedBadge target={stableHost.stopped} url={url} />
    ) : null
  }
  const kind = serverKindLabel(info?.commandLine, port.processName)
  const worktreeName = port.kind === 'workspace' ? port.owner.displayName : null
  const uptime = info?.uptimeMs != null ? formatUptime(info.uptimeMs) : null
  const viaLabel = via ? t('fleet.devBadge.via', 'via {{proxy}}', { proxy: via.proxy }) : null
  const label = [`:${port.port}`, kind, viaLabel].filter(Boolean).join(' · ')
  const summary = [
    t('fleet.devBadge.summary', '{{kind}} on port {{port}}', { kind, port: port.port }),
    viaLabel,
    worktreeName,
    uptime ? t('fleet.devBadge.uptime', 'up {{value}}', { value: uptime }) : null,
    buildStatusSummary(t, buildStatus)
  ]
    .filter(Boolean)
    .join(' · ')
  const restartPtyId = canRestartFromBadge({ info, terminal, terminalAgent }) ? info?.ptyId : null
  const canStop = canStopFromBadge(port)

  return (
    <span
      className="flex shrink-0 items-center"
      // The address field focuses its input on any press; the badge and its menu keep their own clicks.
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <PublicLinkChip port={port.port} />
      <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                data-forca-dev-badge=""
                aria-label={t('fleet.devBadge.ariaLabel', 'Local server: {{value}}. Actions', {
                  value: summary
                })}
                className={cn(
                  'flex max-w-60 shrink-0 items-center gap-1 rounded-full border border-border/70 px-2 py-px font-mono text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  open && 'bg-accent text-foreground'
                )}
              >
                <BuildStatusLight status={buildStatus} />
                <span className="truncate">{label}</span>
              </button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {summary}
          </TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" side="bottom" sideOffset={6} className="w-64">
          <DropdownMenuLabel>
            <span className="block text-foreground">
              {kind} · :{port.port}
              {uptime ? (
                <span className="font-normal text-muted-foreground">
                  {' · '}
                  {t('fleet.devBadge.uptime', 'up {{value}}', { value: uptime })}
                </span>
              ) : null}
            </span>
            <span className="mt-0.5 block truncate font-normal text-muted-foreground">
              {worktreeName
                ? t('fleet.devBadge.runsIn', 'Runs in {{value}}', { value: worktreeName })
                : t('fleet.devBadge.outsideWorkspaces', 'Not started from a workspace')}
            </span>
            {via ? <ProxyNote via={via} url={url} /> : null}
          </DropdownMenuLabel>
          <BuildStatusMenuItems
            status={buildStatus}
            browserPageId={browserPageId}
            browserTabId={browserTabId}
            worktreeId={worktreeId}
          />
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={!terminal}
            onSelect={() =>
              terminal &&
              revealTerminalPane({
                worktreeId: terminal.worktreeId,
                tabId: terminal.tabId,
                leafId: null,
                executionHostId: null
              })
            }
          >
            <SquareTerminal />
            {terminal
              ? t('fleet.devBadge.openTerminal', 'Open its terminal')
              : t('fleet.devBadge.noTerminal', 'Not started in a Forca terminal')}
          </DropdownMenuItem>
          <AppRoutesSubmenu
            url={url}
            browserPageId={browserPageId}
            folder={info?.launchCwd ?? (port.kind === 'workspace' ? port.owner.path : null)}
          />
          <AppStatesSubmenu url={url} browserPageId={browserPageId} />
          <TwoUsersMenuItem worktreeId={worktreeId} browserTabId={browserTabId} url={url} />
          <ResetSiteMenuItem browserPageId={browserPageId} url={url} />
          <DropdownMenuItem
            onSelect={() => setServerLogView(browserTabId, logView === 'open' ? null : 'open')}
          >
            <PanelBottom />
            {logView === 'open'
              ? t('fleet.serverLog.hide', 'Hide server log')
              : t('fleet.serverLog.show', 'Show server log')}
          </DropdownMenuItem>
          {restartPtyId && pid ? (
            <DropdownMenuItem
              onSelect={() => {
                void restartDevServer({ ptyId: restartPtyId, pid, port: port.port }).then(
                  (result) => {
                    if (!result.ok) {
                      toast.error(result.reason)
                    }
                  }
                )
              }}
            >
              <RotateCw />
              {t('fleet.devBadge.restart', 'Restart')}
            </DropdownMenuItem>
          ) : null}
          {canStop ? (
            <DropdownMenuItem variant="destructive" onSelect={() => void stopDevServer(port)}>
              <Square />
              {t('fleet.devBadge.stop', 'Stop server')}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={() => copyDevServerAddress(port)}>
            <Copy />
            {t('fleet.devBadge.copy', 'Copy address')}
          </DropdownMenuItem>
          {port.kind === 'workspace' ? (
            <StableAddressCopyItems worktreeId={port.owner.worktreeId} pageUrl={url} />
          ) : null}
          <PhoneQrMenuItem
            browserPageId={browserPageId}
            url={url}
            port={port}
            ports={ports}
            kind={kind}
          />
          <PublicLinkMenuItem browserPageId={browserPageId} port={port} />
          <LighthouseMenuItem browserPageId={browserPageId} worktreeId={worktreeId} url={url} />
          <DropdownMenuSeparator />
          <PageCheckMenuItem />
        </DropdownMenuContent>
      </DropdownMenu>
      <AppRouteDialog browserPageId={browserPageId} />
      <SaveAppStateDialog browserPageId={browserPageId} />
      <TwoUsersDialog browserTabId={browserTabId} />
      <ResetSiteDialog browserPageId={browserPageId} />
      <PhoneQrDialog browserPageId={browserPageId} />
      <PublicLinkDialog browserPageId={browserPageId} />
      <LighthouseDialog browserPageId={browserPageId} />
    </span>
  )
}
