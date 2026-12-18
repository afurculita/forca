import { Copy, PanelBottom, RotateCw, Square, SquareTerminal } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { revealTerminalPane } from '@/lib/workspace/activation/reveal-terminal-pane'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import type { FleetBuildStatus } from '../../../../../shared/fleet/build-status'
import { formatUptime } from '../dev-badge/dev-badge-model'
import { ProxyNote } from '../dev-badge/ProxyNote'
import {
  canStopFromBadge,
  copyDevServerAddress,
  restartDevServer,
  stopDevServer
} from '../dev-badge/dev-badge-actions'
import { setServerLogView, useServerLogView } from '../server-log/server-log-state'
import { PageCheckMenuItem } from '../page-check/PageCheckMenuItem'
import { AppRoutesSubmenu } from '../app-routes/AppRoutesSubmenu'
import { AppStatesSubmenu } from '../app-states/AppStatesSubmenu'
import { TwoUsersMenuItem } from '../app-states/TwoUsersDialog'
import { ResetSiteMenuItem } from '../app-states/ResetSiteDialog'
import { StableAddressCopyItems } from '../stable-hosts/StableAddressCopyItems'
import { PhoneQrMenuItem } from '../phone-qr/PhoneQrDialog'
import { PublicLinkMenuItem } from '../public-link/PublicLinkMenuItem'
import { LighthouseMenuItem } from '../lighthouse/LighthouseDialog'
import { BuildStatusMenuItems } from '../build-status/BuildStatusLight'
import type { DevServer } from './use-dev-server'
import type { ServerTerminal } from './use-server-terminal'

/**
 * Forca fork (LOCAL-255, fleet/plans/dev-pill.md): the dev pill's menu for the local server. It
 * names the workspace that runs the server and how long it has run, and can open its terminal,
 * show its log under the page (LOCAL-264), restart it, stop it, or copy its address.
 */
export function DevServerMenu({
  url,
  browserTabId,
  browserPageId,
  worktreeId,
  server,
  port,
  terminal,
  restartPtyId,
  buildStatus
}: {
  url: string
  browserTabId: string
  browserPageId: string
  worktreeId: string
  server: DevServer
  port: WorkspacePort
  terminal: ServerTerminal | null
  restartPtyId: string | null
  buildStatus: FleetBuildStatus | null
}): React.JSX.Element {
  const t = useTranslate()
  const logView = useServerLogView(browserTabId)
  const { info, via, kind, ports } = server
  const worktreeName = port.kind === 'workspace' ? port.owner.displayName : null
  const uptime = info?.uptimeMs != null ? formatUptime(info.uptimeMs) : null
  const pid = port.pid
  return (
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
            void restartDevServer({ ptyId: restartPtyId, pid, port: port.port }).then((result) => {
              if (!result.ok) {
                toast.error(result.reason)
              }
            })
          }}
        >
          <RotateCw />
          {t('fleet.devBadge.restart', 'Restart')}
        </DropdownMenuItem>
      ) : null}
      {canStopFromBadge(port) ? (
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
  )
}
