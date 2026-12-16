import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { firstPageWithErrors, usePageErrorTotals } from './page-errors-store'

/**
 * Forca fork (LOCAL-262): a red count on a tab whose page, served from this Mac, logged errors
 * since it last loaded. Click opens DevTools on that page.
 */
export function PageErrorCount({ tab }: { tab: BrowserWorkspace }): React.JSX.Element | null {
  const t = useTranslate()
  const pageIds = tab.pageIds && tab.pageIds.length > 0 ? tab.pageIds : [tab.activePageId ?? tab.id]
  const totals = usePageErrorTotals(pageIds)
  const total = totals.console + totals.requests
  if (total === 0) {
    return null
  }
  const parts = [
    totals.console > 0
      ? t('fleet.pageErrors.console', '{{count}} console errors', { count: totals.console })
      : null,
    totals.requests > 0
      ? t('fleet.pageErrors.requests', '{{count}} failed requests', { count: totals.requests })
      : null
  ].filter(Boolean)
  const summary = parts.join(' · ')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          data-forca-page-errors={total}
          aria-label={t('fleet.pageErrors.ariaLabel', '{{value}}. Open DevTools', {
            value: summary
          })}
          className="ml-1 flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-medium text-white tabular-nums focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          // The tab activates on press; the count keeps its own click.
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation()
            const browserPageId = firstPageWithErrors(pageIds)
            if (browserPageId) {
              void window.api.browser.openDevTools({ browserPageId })
            }
          }}
        >
          {total > 99 ? '99+' : total}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {summary}
      </TooltipContent>
    </Tooltip>
  )
}
