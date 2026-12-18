import { useMemo } from 'react'
import { TriangleAlert } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { usePageErrorTotals } from '../page-errors/page-errors-store'
import { PILL_ERROR, PILL_SEGMENT } from './pill-styles'

// Forca fork (LOCAL-262, fleet/plans/dev-pill.md): `⚠ 3` on the dev pill when the page has console
// errors or failed requests. A click opens the dev panel, where the notes and Fix with agent are.

export function PillErrors({
  browserPageId,
  onOpen
}: {
  browserPageId: string
  onOpen: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const pageIds = useMemo(() => [browserPageId], [browserPageId])
  const totals = usePageErrorTotals(pageIds)
  const count = totals.console + totals.requests
  if (count === 0) {
    return null
  }
  return (
    <button
      type="button"
      data-forca-pill-errors={count}
      aria-label={t('fleet.devPill.errors', '{{count}} errors on this page. Open the dev panel', {
        count
      })}
      title={t(
        'fleet.devPill.errorsTip',
        '{{console}} console errors · {{requests}} failed requests',
        {
          console: totals.console,
          requests: totals.requests
        }
      )}
      className={cn(PILL_SEGMENT, PILL_ERROR, 'font-medium tabular-nums')}
      onClick={onOpen}
    >
      <TriangleAlert className="size-3" />
      {count}
    </button>
  )
}
