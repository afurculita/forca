import { RotateCw, Square, SquareTerminal } from 'lucide-react'
import { toast } from 'sonner'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { revealTerminalPane } from '@/lib/workspace/activation/reveal-terminal-pane'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import type { FleetBuildStatus } from '../../../../../shared/fleet/build-status'
import { formatUptime } from '../dev-badge/dev-badge-model'
import { ProxyNote } from '../dev-badge/ProxyNote'
import { canStopFromBadge, restartDevServer, stopDevServer } from '../dev-badge/dev-badge-actions'
import { BuildStatusLight, BuildStatusMenuItems } from '../build-status/BuildStatusLight'
import type { DevServer } from './use-dev-server'
import type { ServerTerminal } from './use-server-terminal'
import { HEADER_BUTTON, HEADER_ICON } from './dev-panel-styles'

/**
 * Forca fork (LOCAL-255, fleet/plans/dev-pill.md): the top of the dev panel. The server, how long
 * it has run and where; Restart, Stop and its terminal; the build state (LOCAL-263).
 */
export function DevPanelHeader({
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
  const { info, via, kind } = server
  const worktreeName = port.kind === 'workspace' ? port.owner.displayName : null
  const uptime = info?.uptimeMs != null ? formatUptime(info.uptimeMs) : null
  const pid = port.pid
  const terminalLabel = terminal
    ? t('fleet.devBadge.openTerminal', 'Open its terminal')
    : t('fleet.devBadge.noTerminal', 'Not started in a Forca terminal')
  const stopLabel = t('fleet.devBadge.stop', 'Stop server')
  return (
    <>
      <div className="flex items-center gap-2 px-1 pb-0.5">
        <BuildStatusLight status={buildStatus} />
        <span className="min-w-0 truncate text-[13px] font-semibold text-foreground">
          {kind} · :{port.port}
        </span>
        {uptime ? (
          <span className="shrink-0 text-[11.5px] text-muted-foreground">
            {t('fleet.devBadge.uptime', 'up {{value}}', { value: uptime })}
          </span>
        ) : null}
        <span className="ml-auto flex shrink-0 items-center gap-1">
          {restartPtyId && pid ? (
            <DropdownMenuItem
              className={HEADER_BUTTON}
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
          {canStopFromBadge(port) ? (
            <DropdownMenuItem
              variant="destructive"
              className={HEADER_ICON}
              aria-label={stopLabel}
              title={stopLabel}
              onSelect={() => void stopDevServer(port)}
            >
              <Square />
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            disabled={!terminal}
            className={HEADER_ICON}
            aria-label={terminalLabel}
            title={terminalLabel}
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
          </DropdownMenuItem>
        </span>
      </div>
      <div className="px-1 pb-2 text-[11.5px] text-muted-foreground">
        <span className="block truncate">
          {worktreeName
            ? t('fleet.devBadge.runsIn', 'Runs in {{value}}', { value: worktreeName })
            : t('fleet.devBadge.outsideWorkspaces', 'Not started from a workspace')}
        </span>
        {via ? <ProxyNote via={via} url={url} /> : null}
      </div>
      <BuildStatusMenuItems
        status={buildStatus}
        browserPageId={browserPageId}
        browserTabId={browserTabId}
        worktreeId={worktreeId}
      />
    </>
  )
}
