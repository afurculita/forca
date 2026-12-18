import { Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { translate } from '@/i18n/i18n'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import {
  firstBuildErrorLine,
  type FleetBuildStatus
} from '../../../../../shared/fleet/build-status'
import { fixPageWithAgent } from '../page-errors/fix-with-agent'

// Forca fork (LOCAL-263): the dev pill's light shows what the live-reload socket says: green when
// built (or when nothing is known), amber and pulsing while it rebuilds, red when the build failed.

export function BuildStatusLight({
  status
}: {
  status: FleetBuildStatus | null
}): React.JSX.Element {
  return (
    <span
      data-forca-build-status={status?.state ?? 'unknown'}
      className={cn(
        'size-[7px] shrink-0 rounded-full ring-[3px]',
        status?.state === 'building'
          ? 'animate-pulse bg-status-warning ring-status-warning/20'
          : status?.state === 'error'
            ? 'bg-destructive ring-destructive/20'
            : 'bg-status-success ring-status-success/15'
      )}
      aria-hidden
    />
  )
}

type Translate = ReturnType<typeof useTranslate>

/** For the badge's tooltip: `build failed: <first line>` or `rebuilding`; null when built. */
export function buildStatusSummary(t: Translate, status: FleetBuildStatus | null): string | null {
  if (status?.state === 'building') {
    return t('fleet.buildStatus.building', 'rebuilding')
  }
  if (status?.state !== 'error') {
    return null
  }
  const line = firstBuildErrorLine(status.error)
  return line
    ? t('fleet.buildStatus.failedWith', 'build failed: {{value}}', { value: line })
    : t('fleet.buildStatus.failed', 'build failed')
}

/** Sends the page's errors (and a build error, if any) to the room's agent; warns when it cannot. */
export function fixWithAgentOrWarn(
  workspace: { id: string; worktreeId: string },
  browserPageId: string,
  buildError: string | null
): void {
  void fixPageWithAgent(workspace, browserPageId, buildError).catch((error: unknown) => {
    toast.error(translate('fleet.pageErrors.fixFailed', 'Could not send the errors to the agent'), {
      description: error instanceof Error ? error.message : undefined
    })
  })
}

/** The build's state at the top of the badge's menu; a failed build can go to the room's agent. */
export function BuildStatusMenuItems({
  status,
  browserPageId,
  browserTabId,
  worktreeId
}: {
  status: FleetBuildStatus | null
  browserPageId: string
  browserTabId: string
  worktreeId: string
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!status) {
    return null
  }
  if (status.state !== 'error') {
    return (
      <div className="px-2 pb-1.5 text-xs text-muted-foreground" data-forca-build-line="">
        {status.state === 'building'
          ? t('fleet.buildStatus.buildingLine', 'Rebuilding…')
          : t('fleet.buildStatus.okLine', 'Built · live reload connected')}
      </div>
    )
  }
  return (
    <>
      <div className="px-2 pb-1.5" data-forca-build-line="">
        <div className="text-xs font-medium text-destructive">
          {t('fleet.buildStatus.failedTitle', 'Build failed')}
        </div>
        {status.error ? (
          <div className="mt-1 line-clamp-4 font-mono text-[11px] break-words whitespace-pre-wrap text-muted-foreground">
            {status.error}
          </div>
        ) : null}
      </div>
      <DropdownMenuItem
        onSelect={() =>
          fixWithAgentOrWarn({ id: browserTabId, worktreeId }, browserPageId, status.error)
        }
      >
        <Sparkles />
        {t('fleet.pageErrors.fixWithAgent', 'Fix with agent')}
      </DropdownMenuItem>
    </>
  )
}
