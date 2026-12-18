import { Play } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { FleetStableHostTarget } from '../../../../../shared/fleet/stable-hosts'
import { useRememberedDevServerForWorktree } from '../dev-badge/dev-server-memory'
import { startRememberedDevServer } from '../dev-badge/dev-server-start'
import { StableAddressCopyItems } from '../stable-hosts/StableAddressCopyItems'
import { PILL_SEGMENT } from './pill-styles'

/**
 * Forca fork (LOCAL-258, fleet/plans/dev-pill.md): the dev pill's `○ stopped · <workspace>` on a
 * stable `*.forca.localhost` page whose workspace runs no server. Like the server-down card
 * (LOCAL-256), it can start the command that last ran there. The page reloads by itself once the
 * server answers.
 */
export function PillStopped({
  target,
  url,
  narrow
}: {
  target: FleetStableHostTarget
  url: string
  /** A narrow address bar: only the ring, the words are in its label. */
  narrow: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const entry = useRememberedDevServerForWorktree(target.worktreeId)
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-forca-stable-host-stopped=""
          aria-label={t('fleet.stableHost.stoppedAria', 'No server runs in {{name}}. Actions', {
            name: target.worktreeName
          })}
          className={cn(
            PILL_SEGMENT,
            'max-w-60 gap-1.5 font-mono text-muted-foreground hover:text-foreground',
            narrow ? 'px-[7px]' : 'px-2'
          )}
        >
          <span
            className="size-[7px] shrink-0 rounded-full border-[1.5px] border-status-warning"
            aria-hidden
          />
          {narrow ? null : (
            <span className="truncate">
              {t('fleet.stableHost.stopped', 'stopped · {{name}}', { name: target.worktreeName })}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="bottom" sideOffset={6} className="w-64">
        <DropdownMenuLabel>
          <span className="block text-foreground">
            {t('fleet.stableHost.nothingRuns', 'Nothing runs in {{name}}', {
              name: target.worktreeName
            })}
          </span>
          <span className="mt-0.5 block truncate font-normal text-muted-foreground">
            {entry
              ? t('fleet.stableHost.lastRun', 'Last started with {{command}}', {
                  command: entry.command
                })
              : t('fleet.stableHost.startHint', 'Start its dev server to see this page.')}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {entry ? (
          <DropdownMenuItem
            onSelect={() => {
              void startRememberedDevServer(entry).then((result) => {
                if (result === 'failed') {
                  toast.error(
                    t('fleet.devServerDown.failed', 'Its workspace is gone, so it could not start.')
                  )
                }
              })
            }}
          >
            <Play />
            {t('fleet.devServerDown.start', 'Start it')}
          </DropdownMenuItem>
        ) : null}
        <StableAddressCopyItems worktreeId={target.worktreeId} pageUrl={url} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
