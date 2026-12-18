import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'

/**
 * Forca fork (fleet/plans/link-routing.md, step 7, "ask Haiku"; link-routing-next.md, step 7):
 * Haiku, or a space name in the Slack channel, page title or address, points an unsure link to
 * another space; or a meeting's name points, not clearly, to a project. One click moves the link
 * there (and teaches Forca, like Move) or opens the project; nothing moves by itself.
 */

/** Why Forca suggests this space. */
export type SuggestionWhy =
  | { kind: 'haiku' }
  | { kind: 'name'; where: 'channel' | 'title' | 'address' }
  | { kind: 'meeting'; title: string }

function useTexts(why: SuggestionWhy, space: string) {
  const t = useTranslate()
  if (why.kind === 'meeting') {
    return {
      title: t('fleet.linkRouting.suggest.meetingTitle', 'Is “{{title}}” about {{space}}?', {
        title: why.title,
        space
      }),
      why: t(
        'fleet.linkRouting.suggest.meetingWhy',
        'Its name is short, or names more than one project, so Forca asks first.'
      ),
      move: t('fleet.linkRouting.suggest.open', 'Open {{space}}', { space }),
      keep: t('fleet.linkRouting.suggest.notNow', 'Not now')
    }
  }
  const keep = t('fleet.linkRouting.suggest.keep', 'Keep here')
  const move = t('fleet.linkRouting.suggest.move', 'Move there')
  if (why.kind === 'haiku') {
    return {
      title: t('fleet.linkRouting.suggest.title', 'Haiku thinks this is for {{space}}', { space }),
      why: t(
        'fleet.linkRouting.suggest.why',
        'From the address, the page title and your space names.'
      ),
      move,
      keep
    }
  }
  const whyText =
    why.where === 'channel'
      ? t('fleet.linkRouting.suggest.nameChannel', 'The channel it came from names this space.')
      : why.where === 'title'
        ? t('fleet.linkRouting.suggest.nameTitle', 'The page title names this space.')
        : t('fleet.linkRouting.suggest.nameAddress', 'The address names this space.')
  return {
    title: t('fleet.linkRouting.suggest.nameLooks', 'This looks like {{space}}', { space }),
    why: whyText,
    move,
    keep
  }
}

export type LinkSuggestionProps = {
  why: SuggestionWhy
  spaceName: string
  spaceColor: string | null
  onMove: () => void
  onKeep: () => void
}

export function LinkSuggestionChip({
  why,
  spaceName,
  spaceColor,
  onMove,
  onKeep
}: LinkSuggestionProps): React.JSX.Element {
  const texts = useTexts(why, spaceName)
  return (
    <div
      data-testid="fleet-link-suggestion-chip"
      data-why={why.kind}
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
        <Button type="button" variant="ghost-muted" size="sm-notice" onClick={onKeep}>
          {texts.keep}
        </Button>
        <Button type="button" size="sm-notice" onClick={onMove}>
          {texts.move}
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
