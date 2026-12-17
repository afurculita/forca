import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { CHIP_DURATION_MS, replaceLandingToast } from './LinkLandingChip'
import { LinkMoveMenu, type LandingPlace } from './LinkMoveMenu'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 2): an unsure link went to the sidebar's
 * Unsorted list. Nothing opened, so this chip says where it went, with Open here and Move.
 */

export type UnsortedChipProps = {
  /** The site, shown so you know which link this was. */
  site: string
  /** The workspace on screen, offered first by Move. */
  here: LandingPlace | null
  recent: readonly LandingPlace[]
  onOpenHere: () => void
  onMove: (worktreeId: string) => void
}

export function UnsortedChip({
  site,
  here,
  recent,
  onOpenHere,
  onMove
}: UnsortedChipProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      data-testid="fleet-link-unsorted-chip"
      className="relative flex w-full flex-col gap-3 rounded-xl border border-[var(--notice-border)] bg-[var(--notice-surface)] p-4 text-popover-foreground shadow-notice"
    >
      <div className="min-w-0">
        <p className="text-[15px] font-semibold leading-[1.3] tracking-[-0.005em] [overflow-wrap:anywhere]">
          {t('fleet.linkRouting.unsortedChip.title', 'Kept in Unsorted')}
        </p>
        <p className="mt-0.5 text-[13px] leading-[1.45] text-[var(--notice-description)] [overflow-wrap:anywhere]">
          {t(
            'fleet.linkRouting.unsortedChip.why',
            'Forca is not sure where {{site}} belongs. It waits in the sidebar.',
            { site }
          )}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <LinkMoveMenu
          backTo={null}
          recent={here ? [here, ...recent] : recent}
          here
          onMove={onMove}
        />
        <Button type="button" size="sm-notice" onClick={onOpenHere}>
          {t('fleet.linkRouting.unsortedChip.openHere', 'Open here')}
        </Button>
      </div>
    </div>
  )
}

/** Replaces the landing chip, like a second link's chip would. */
export function showUnsortedChip(props: UnsortedChipProps): void {
  const id = replaceLandingToast()
  const close = (run: () => void) => () => {
    toast.dismiss(id)
    run()
  }
  toast.custom(
    () => (
      <UnsortedChip
        {...props}
        onOpenHere={close(props.onOpenHere)}
        onMove={(worktreeId) => close(() => props.onMove(worktreeId))()}
      />
    ),
    {
      id,
      className: 'w-[var(--width)]',
      duration: CHIP_DURATION_MS,
      closeButton: false,
      dismissible: true
    }
  )
}
