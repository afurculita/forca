import { useState } from 'react'
import { Bug, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { translate } from '@/i18n/i18n'
import { useTranslate } from '@/i18n/use-translate'
import type { BrowserWorkspace } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { fixPageWithAgent } from './fix-with-agent'
import { firstPageWithErrors, usePageErrorTotals } from './page-errors-store'
import { RequestErrorNotes } from './RequestErrorNotes'

function fixWithAgent(tab: BrowserWorkspace, browserPageId: string): void {
  void fixPageWithAgent(tab, browserPageId).catch((error: unknown) => {
    toast.error(translate('fleet.pageErrors.fixFailed', 'Could not send the errors to the agent'), {
      description: error instanceof Error ? error.message : undefined
    })
  })
}

/**
 * Forca fork (LOCAL-262): a red count on a tab whose page, served from this Mac, logged errors
 * since it last loaded. Its menu sends them to the room's agent (LOCAL-265) or opens DevTools,
 * under plain-English notes on blocked requests (LOCAL-266).
 */
export function PageErrorCount({ tab }: { tab: BrowserWorkspace }): React.JSX.Element | null {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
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
  const withErrors = (): string | null => firstPageWithErrors(pageIds)
  return (
    <span
      className="flex shrink-0 items-center"
      // The tab activates or starts a drag on press; the count and its menu keep their own clicks.
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                data-forca-page-errors={total}
                aria-label={t('fleet.pageErrors.menuLabel', '{{value}}. Actions', {
                  value: summary
                })}
                className="ml-1 flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-medium text-white tabular-nums focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {total > 99 ? '99+' : total}
              </button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={6}>
            {summary}
          </TooltipContent>
        </Tooltip>
        <DropdownMenuContent
          align="start"
          side="bottom"
          sideOffset={6}
          className="max-w-80 min-w-56"
        >
          <RequestErrorNotes browserPageId={open ? withErrors() : null} />
          <DropdownMenuItem
            onSelect={() => {
              const browserPageId = withErrors()
              if (browserPageId) {
                fixWithAgent(tab, browserPageId)
              }
            }}
          >
            <Sparkles />
            {t('fleet.pageErrors.fixWithAgent', 'Fix with agent')}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              const browserPageId = withErrors()
              if (browserPageId) {
                void window.api.browser.openDevTools({ browserPageId })
              }
            }}
          >
            <Bug />
            {t('fleet.pageErrors.openDevTools', 'Open DevTools')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  )
}
