// Forca fork: tabs parked at a session's start (fleet/plans/focus-tools.md, step 4), on the break
// card and the Focus page: their titles and "Reopen all". Nothing when none are parked.
import { useTranslate } from '@/i18n/use-translate'
import { useFocusLog } from './focus-log-store'
import { reopenParkedTabs } from './focus-park'

const SHOWN = 5

export function FocusParkedTabs({
  compact = false
}: {
  compact?: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const parked = useFocusLog((state) => state.parked)
  const tabs = Object.values(parked).sort((a, b) => a.at - b.at)
  if (tabs.length === 0) {
    return null
  }
  return (
    <div
      className="flex flex-col gap-1.5 rounded-lg border border-border p-3 text-[11.5px]"
      data-forca-focus-parked={tabs.length}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">
          {t('fleet.focus.parkedTitle', '{{number}} tabs parked', { number: tabs.length })}
        </span>
        <button
          type="button"
          className="rounded-md border border-border px-2 py-0.5 hover:bg-accent"
          onClick={reopenParkedTabs}
          data-forca-focus-reopen=""
        >
          {t('fleet.focus.reopenAll', 'Reopen all')}
        </button>
      </div>
      {compact
        ? null
        : tabs.slice(0, SHOWN).map((tab) => (
            <span key={tab.id} className="truncate text-muted-foreground" title={tab.url}>
              {tab.title}
            </span>
          ))}
      {!compact && tabs.length > SHOWN ? (
        <span className="text-muted-foreground">
          {t('fleet.focus.parkedMore', 'and {{number}} more', { number: tabs.length - SHOWN })}
        </span>
      ) : null}
    </div>
  )
}
