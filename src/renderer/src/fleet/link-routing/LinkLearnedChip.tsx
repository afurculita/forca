import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { CHIP_DURATION_MS, replaceLandingToast } from './LinkLandingChip'

/**
 * Forca fork (fleet/plans/link-routing-next.md, step 3): a receipt for a rule Forca learned by
 * itself after the same move twice, or turned off after a move against it; and (step 7) waiting
 * Unsorted links a new rule filed. Undo takes it back.
 */

export type LearnedChipProps = {
  kind: 'learned' | 'turned-off' | 'filed'
  /** What the rule matches: `linear.app/acme`, or `payments (Channel) in Slack`. */
  what: string
  /** How many Unsorted links were filed (kind `filed`). */
  count?: number
  spaceName: string
  spaceColor: string | null
  onUndo: () => void
}

function useTexts(kind: LearnedChipProps['kind'], what: string, space: string, count: number) {
  const t = useTranslate()
  if (kind === 'filed') {
    return {
      title: t('fleet.linkRouting.filed.title', 'Filed {{count}} Unsorted links in {{space}}', {
        count,
        space,
        defaultValue_one: 'Filed {{count}} Unsorted link in {{space}}'
      }),
      why: t('fleet.linkRouting.filed.why', 'A new rule fits them: {{what}}', { what })
    }
  }
  return kind === 'learned'
    ? {
        title: t('fleet.linkRouting.learned.title', 'Learned: {{what}} → {{space}}', {
          what,
          space
        }),
        why: t(
          'fleet.linkRouting.learned.why',
          'You moved links like this there twice, so they will go there now.'
        )
      }
    : {
        title: t('fleet.linkRouting.learned.offTitle', 'Turned off: {{what}} → {{space}}', {
          what,
          space
        }),
        why: t(
          'fleet.linkRouting.learned.offWhy',
          'You moved a link away from where this learned rule sent it.'
        )
      }
}

export function LearnedChip({
  kind,
  what,
  count = 0,
  spaceName,
  spaceColor,
  onUndo
}: LearnedChipProps): React.JSX.Element {
  const t = useTranslate()
  const texts = useTexts(kind, what, spaceName, count)
  return (
    <div
      data-testid="fleet-link-learned-chip"
      data-kind={kind}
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
          {texts.title}
        </p>
        <p className="mt-0.5 text-[13px] leading-[1.45] text-[var(--notice-description)] [overflow-wrap:anywhere]">
          {texts.why}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="ghost-muted" size="sm-notice" onClick={onUndo}>
          {t('fleet.linkRouting.undo', 'Undo')}
        </Button>
      </div>
    </div>
  )
}

/** Replaces the landing chip, like a second link's chip would. */
export function showLearnedChip(props: LearnedChipProps): void {
  const id = replaceLandingToast()
  toast.custom(
    () => (
      <LearnedChip
        {...props}
        onUndo={() => {
          toast.dismiss(id)
          props.onUndo()
        }}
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
