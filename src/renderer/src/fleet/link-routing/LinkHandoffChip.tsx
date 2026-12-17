import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { CHIP_DURATION_MS, replaceLandingToast } from './LinkLandingChip'
import { linkReasonText } from './link-reason-text'
import type { LinkReason } from './link-route-types'

/**
 * Forca fork (fleet/plans/link-routing.md, step 4): a Zoom, Figma or Slack link opened in its app,
 * or a Meet call in your other browser, with a way to open it in Forca instead.
 */

export type HandoffChipProps = {
  /** The app's name, or null for "your other browser" (Meet). */
  appName: string | null
  reason: LinkReason
  onOpenHere: () => void
}

/** "Opened in Zoom", with a way to open the page in Forca instead (step 4). */
export function HandoffChip({ appName, reason, onOpenHere }: HandoffChipProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <div
      data-testid="fleet-link-handoff-chip"
      className="relative flex w-full flex-col gap-3 rounded-xl border border-[var(--notice-border)] bg-[var(--notice-surface)] p-4 text-popover-foreground shadow-notice"
    >
      <div className="min-w-0">
        <p className="text-[15px] font-semibold leading-[1.3] tracking-[-0.005em] [overflow-wrap:anywhere]">
          {appName
            ? t('fleet.linkRouting.handoff.openedInApp', 'Opened in {{app}}', { app: appName })
            : t('fleet.linkRouting.handoff.openedInBrowser', 'Opened in your other browser')}
        </p>
        <p className="mt-0.5 text-[13px] leading-[1.45] text-[var(--notice-description)] [overflow-wrap:anywhere]">
          {linkReasonText(t, reason)}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="ghost-muted" size="sm-notice" onClick={onOpenHere}>
          {t('fleet.linkRouting.handoff.openHere', 'Open here instead')}
        </Button>
      </div>
    </div>
  )
}

/** Replaces the landing chip, like a second link's chip would. */
export function showHandoffChip(props: HandoffChipProps): void {
  const id = replaceLandingToast()
  toast.custom(
    () => (
      <HandoffChip
        {...props}
        onOpenHere={() => {
          toast.dismiss(id)
          props.onOpenHere()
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
