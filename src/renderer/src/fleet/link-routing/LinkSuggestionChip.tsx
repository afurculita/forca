import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'

/**
 * Forca fork (fleet/plans/link-routing.md, step 7, "ask Haiku"): Haiku thinks an unsure link
 * belongs in another space. One click moves it there (and teaches Forca, like Move); nothing
 * moves by itself.
 */

export type LinkSuggestionProps = {
  spaceName: string
  spaceColor: string | null
  onMove: () => void
  onKeep: () => void
}

export function LinkSuggestionChip({
  spaceName,
  spaceColor,
  onMove,
  onKeep
}: LinkSuggestionProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      data-testid="fleet-link-suggestion-chip"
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
          {t('fleet.linkRouting.suggest.title', 'Haiku thinks this is for {{space}}', {
            space: spaceName
          })}
        </p>
        <p className="mt-0.5 text-[13px] leading-[1.45] text-[var(--notice-description)] [overflow-wrap:anywhere]">
          {t(
            'fleet.linkRouting.suggest.why',
            'From the address, the page title and your space names.'
          )}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="ghost-muted" size="sm-notice" onClick={onKeep}>
          {t('fleet.linkRouting.suggest.keep', 'Keep here')}
        </Button>
        <Button type="button" size="sm-notice" onClick={onMove}>
          {t('fleet.linkRouting.suggest.move', 'Move there')}
        </Button>
      </div>
    </div>
  )
}

const SUGGESTION_DURATION_MS = 12_000
let count = 0

export function showLinkSuggestion(props: Omit<LinkSuggestionProps, 'onKeep'>): void {
  count += 1
  const id = `fleet-link-suggestion-${count}`
  toast.custom(
    () => (
      <LinkSuggestionChip
        {...props}
        onMove={() => {
          toast.dismiss(id)
          props.onMove()
        }}
        onKeep={() => toast.dismiss(id)}
      />
    ),
    {
      id,
      className: 'w-[var(--width)]',
      duration: SUGGESTION_DURATION_MS,
      closeButton: false,
      dismissible: true
    }
  )
}
