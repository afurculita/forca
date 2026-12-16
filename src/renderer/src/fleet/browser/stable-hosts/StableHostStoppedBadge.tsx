import { Link, Play } from 'lucide-react'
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
import type { FleetStableHostTarget } from '../../../../../shared/fleet/stable-hosts'
import { useRememberedDevServerForWorktree } from '../dev-badge/dev-server-memory'
import { startRememberedDevServer } from '../dev-badge/dev-server-start'
import { copyStableAddress } from './stable-host-actions'

/**
 * Forca fork (LOCAL-258): the address-bar badge on a stable `*.forca.localhost` page whose
 * workspace runs no server. Like the server-down card (LOCAL-256), it can start the command that
 * last ran there. The page reloads by itself once the server answers.
 */
export function StableHostStoppedBadge({
  target,
  url
}: {
  target: FleetStableHostTarget
  url: string
}): React.JSX.Element {
  const t = useTranslate()
  const entry = useRememberedDevServerForWorktree(target.worktreeId)
  return (
    <span
      className="flex shrink-0 items-center"
      // The address field focuses its input on any press; the badge and its menu keep their own clicks.
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            data-forca-stable-host-stopped=""
            aria-label={t('fleet.stableHost.stoppedAria', 'No server runs in {{name}}. Actions', {
              name: target.worktreeName
            })}
            className="flex max-w-60 shrink-0 items-center gap-1 rounded-full border border-border/70 px-2 py-px font-mono text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="size-1.5 shrink-0 rounded-full bg-status-warning" aria-hidden />
            <span className="truncate">
              {t('fleet.stableHost.stopped', 'stopped · {{name}}', { name: target.worktreeName })}
            </span>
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
                      t(
                        'fleet.devServerDown.failed',
                        'Its workspace is gone, so it could not start.'
                      )
                    )
                  }
                })
              }}
            >
              <Play />
              {t('fleet.devServerDown.start', 'Start it')}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={() => void copyStableAddress(target.worktreeId, url)}>
            <Link />
            {t('fleet.stableHost.copy', 'Copy stable address')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  )
}
