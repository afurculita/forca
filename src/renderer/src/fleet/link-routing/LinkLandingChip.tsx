import { ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import type { LinkReason } from './route-link'

/**
 * Forca fork (fleet/plans/link-routing.md, "the landing chip"): a link from another app opened
 * somewhere other than the screen you were on. Says where and why, with Undo and Move.
 */

export type LandingPlace = { worktreeId: string; name: string; spaceName: string | null }

export type LandingChipProps = {
  place: LandingPlace
  spaceColor: string | null
  reason: LinkReason
  /** Where Move can send the page: where you were first, then recent workspaces. */
  moveTargets: readonly LandingPlace[]
  /** Null when the page was already open, so there is nothing to move. */
  onMove: ((worktreeId: string) => void) | null
  onUndo: () => void
}

function useReasonText(reason: LinkReason): string {
  const t = useTranslate()
  switch (reason.clue) {
    case 'open-tab':
      return t('fleet.linkRouting.why.openTab', 'It was already open here')
    case 'dev-server':
      return t(
        'fleet.linkRouting.why.devServer',
        'This workspace runs the server on port {{port}}',
        {
          port: reason.port
        }
      )
    case 'agent':
      return reason.agent
        ? t('fleet.linkRouting.why.agentNamed', '{{agent}} printed this link here', {
            agent: reason.agent
          })
        : t('fleet.linkRouting.why.agent', 'An agent printed this link here')
    case 'pr':
      return t('fleet.linkRouting.why.pr', 'This workspace has PR #{{number}}', {
        number: reason.number
      })
    case 'mr':
      return t('fleet.linkRouting.why.mr', 'This workspace has MR !{{number}}', {
        number: reason.number
      })
    case 'issue':
      return t('fleet.linkRouting.why.issue', 'This workspace has issue #{{number}}', {
        number: reason.number
      })
    case 'branch':
      return t('fleet.linkRouting.why.branch', 'This workspace is on {{branch}}', {
        branch: reason.branch
      })
    case 'repo':
      return t('fleet.linkRouting.why.repo', 'A link to {{repo}}', { repo: reason.repo })
  }
}

function placeLabel(place: LandingPlace): string {
  return place.spaceName && place.spaceName !== place.name
    ? `${place.spaceName} · ${place.name}`
    : place.name
}

export function LinkLandingChip({
  place,
  spaceColor,
  reason,
  moveTargets,
  onMove,
  onUndo
}: LandingChipProps): React.JSX.Element {
  const t = useTranslate()
  const why = useReasonText(reason)
  const [first, ...rest] = moveTargets
  return (
    <div
      data-testid="fleet-link-landing-chip"
      className="relative flex w-full flex-col gap-3 rounded-xl border border-[var(--notice-border)] bg-[var(--notice-surface)] p-4 text-popover-foreground shadow-notice"
    >
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-[15px] font-semibold leading-[1.3] tracking-[-0.005em] [overflow-wrap:anywhere]">
          {spaceColor ? (
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: spaceColor }}
            />
          ) : null}
          {t('fleet.linkRouting.openedIn', 'Opened in {{place}}', { place: placeLabel(place) })}
        </p>
        <p className="mt-0.5 text-[13px] leading-[1.45] text-[var(--notice-description)] [overflow-wrap:anywhere]">
          {why}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {onMove && first ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost-muted" size="sm-notice">
                {t('fleet.linkRouting.move', 'Move')}
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-56">
              <DropdownMenuItem onSelect={() => onMove(first.worktreeId)}>
                {t('fleet.linkRouting.moveBack', 'Back to {{place}}', {
                  place: placeLabel(first)
                })}
              </DropdownMenuItem>
              {rest.length > 0 ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>{t('fleet.linkRouting.recent', 'Recent')}</DropdownMenuLabel>
                  {rest.map((target) => (
                    <DropdownMenuItem
                      key={target.worktreeId}
                      onSelect={() => onMove(target.worktreeId)}
                    >
                      {placeLabel(target)}
                    </DropdownMenuItem>
                  ))}
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        <Button type="button" variant="default" size="sm-notice" onClick={onUndo}>
          {t('fleet.linkRouting.undo', 'Undo')}
        </Button>
      </div>
    </div>
  )
}

const CHIP_TOAST_ID = 'fleet-link-landing'
const CHIP_DURATION_MS = 6000

/** One chip at a time: a second link replaces the first one's chip. */
export function showLinkLandingChip(props: LandingChipProps): void {
  const close = (run: () => void) => () => {
    toast.dismiss(CHIP_TOAST_ID)
    run()
  }
  toast.custom(
    () => (
      <LinkLandingChip
        {...props}
        onUndo={close(props.onUndo)}
        onMove={props.onMove ? (worktreeId) => close(() => props.onMove?.(worktreeId))() : null}
      />
    ),
    {
      id: CHIP_TOAST_ID,
      className: 'w-[var(--width)]',
      duration: CHIP_DURATION_MS,
      closeButton: false,
      dismissible: true
    }
  )
}
