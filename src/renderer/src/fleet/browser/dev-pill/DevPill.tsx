import { useEffect, useState } from 'react'
import { DropdownMenu, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { buildWatchHint } from '../../../../../shared/fleet/build-status'
import { useBuildStatus } from '../build-status/build-status-store'
import { BuildStatusLight, buildStatusSummary } from '../build-status/BuildStatusLight'
import { useDevServer } from './use-dev-server'
import { useServerTerminal } from './use-server-terminal'
import { usePillTokens } from './use-pill-tokens'
import { PILL_SEGMENT } from './pill-styles'
import { PillErrors } from './PillErrors'
import { PillStopped } from './PillStopped'
import { PillTokens } from './PillTokens'
import { DevPanel } from './DevPanel'
import { DevPillDialogs } from './DevPillDialogs'
import { PillHoverRow } from './PillHoverRow'
import { takeDevPanelRequest, useDevPanelRequest } from './dev-panel-requests'

/**
 * Forca fork (fleet/plans/dev-pill.md): the only dev control in the address bar. At rest it is one
 * quiet `● :3010 node` (LOCAL-255) whose light shows the build (LOCAL-263). It grows only when
 * something is off: `○ stopped` (LOCAL-258), `⚠ 3` errors (LOCAL-262), and a token with ✕ for each
 * change to how the tab behaves. On pages no local server serves, only the tokens show.
 */
export function DevPill({
  url,
  browserTabId,
  browserPageId,
  worktreeId
}: {
  url: string
  browserTabId: string
  browserPageId: string
  worktreeId: string
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const [initialQuery, setInitialQuery] = useState('')
  const server = useDevServer(url, open)
  const { port, info, kind, via, stopped } = server
  const { terminal, restartPtyId } = useServerTerminal(info)
  const buildStatus = useBuildStatus(
    port ? browserPageId : null,
    buildWatchHint(kind, info?.commandLine)
  )
  const tokens = usePillTokens(browserPageId, port?.port ?? null)
  const request = useDevPanelRequest((state) =>
    state.request?.browserPageId === browserPageId ? state.request : null
  )
  const hasServer = port !== null
  // A tool from the hover row or a key asks for the panel, maybe already searched.
  // Taken once: a pill drawn again later must not open the panel again.
  useEffect(() => {
    if (!request) {
      return
    }
    takeDevPanelRequest(request)
    if (hasServer) {
      setInitialQuery(request.query)
      setOpen(true)
    }
  }, [request, hasServer])

  const viaLabel = via ? t('fleet.devBadge.via', 'via {{proxy}}', { proxy: via.proxy }) : null
  const worktreeName = port?.kind === 'workspace' ? port.owner.displayName : null
  const summary = port
    ? [
        t('fleet.devBadge.summary', '{{kind}} on port {{port}}', { kind, port: port.port }),
        viaLabel,
        worktreeName,
        buildStatusSummary(t, buildStatus)
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
  const building = buildStatus?.state === 'building'
  const showPill = port !== null || stopped !== null || tokens.length > 0

  return (
    <span
      className="flex shrink-0 items-center"
      // The address field focuses its input on any press; the pill and its menus keep their own.
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {showPill ? (
        <span
          data-forca-dev-pill=""
          className="group/pill mx-0.5 flex h-[22px] shrink-0 items-stretch overflow-hidden [&>*+*]:border-l [&>*+*]:border-background rounded-[7px] bg-foreground/[0.07] text-foreground"
        >
          {port ? (
            <span className="flex h-full shrink-0 items-stretch">
              <PillHoverRow
                ctx={{
                  url,
                  browserTabId,
                  browserPageId,
                  worktreeId,
                  port,
                  ports: server.ports,
                  kind,
                  restartPtyId
                }}
              />
              <DropdownMenu
                modal={false}
                open={open}
                onOpenChange={(next) => {
                  setOpen(next)
                  if (!next) {
                    setInitialQuery('')
                  }
                }}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        data-forca-dev-badge=""
                        aria-label={t(
                          'fleet.devBadge.ariaLabel',
                          'Local server: {{value}}. Actions',
                          {
                            value: summary
                          }
                        )}
                        className={cn(
                          PILL_SEGMENT,
                          'max-w-60 gap-1.5 px-2 font-mono hover:bg-foreground/[0.06]',
                          open && 'bg-foreground/[0.08]'
                        )}
                      >
                        <BuildStatusLight status={buildStatus} />
                        <span className="truncate">
                          {`:${port.port} ${building ? t('fleet.devPill.building', 'building…') : kind}`}
                          {viaLabel ? ` · ${viaLabel}` : null}
                        </span>
                      </button>
                    </DropdownMenuTrigger>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" sideOffset={6}>
                    {summary}
                  </TooltipContent>
                </Tooltip>
                <DevPanel
                  url={url}
                  browserTabId={browserTabId}
                  browserPageId={browserPageId}
                  worktreeId={worktreeId}
                  server={server}
                  port={port}
                  terminal={terminal}
                  restartPtyId={restartPtyId}
                  buildStatus={buildStatus}
                  initialQuery={initialQuery}
                />
              </DropdownMenu>
            </span>
          ) : null}
          {stopped ? <PillStopped target={stopped} url={url} /> : null}
          {port ? <PillErrors browserPageId={browserPageId} onOpen={() => setOpen(true)} /> : null}
          <PillTokens tokens={tokens} />
        </span>
      ) : null}
      <DevPillDialogs
        url={url}
        browserTabId={browserTabId}
        browserPageId={browserPageId}
        hasServer={port !== null}
      />
    </span>
  )
}
