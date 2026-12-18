import { useMemo } from 'react'
import { Sparkles, TriangleAlert } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { usePageErrorTotals } from '../page-errors/page-errors-store'
import { RequestErrorNotes } from '../page-errors/RequestErrorNotes'
import { fixWithAgentOrWarn } from '../build-status/BuildStatusLight'
import { PANEL_ACTIONS } from './dev-panel-styles'

// Forca fork (LOCAL-262, LOCAL-266, fleet/plans/dev-pill.md): the dev panel's foot when the page
// has errors: what blocked requests mean, and Fix with agent. A failed build has its own Fix with
// agent at the top, which sends the page errors too, so the foot leaves it out then.

export function DevPanelFooter({
  browserTabId,
  browserPageId,
  worktreeId,
  buildFailed
}: {
  browserTabId: string
  browserPageId: string
  worktreeId: string
  buildFailed: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const pageIds = useMemo(() => [browserPageId], [browserPageId])
  const totals = usePageErrorTotals(pageIds)
  if (totals.console + totals.requests === 0) {
    return null
  }
  return (
    <div className="mt-2" data-forca-dev-panel-errors="">
      <RequestErrorNotes browserPageId={browserPageId} />
      <div
        className={`flex items-center gap-2 rounded-lg bg-destructive/10 py-1 pr-1 pl-2 text-[11.5px] text-destructive ${PANEL_ACTIONS}`}
      >
        <TriangleAlert className="size-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate">
          {t(
            'fleet.devPill.errorsTip',
            '{{console}} console errors · {{requests}} failed requests',
            {
              console: totals.console,
              requests: totals.requests
            }
          )}
        </span>
        {buildFailed ? null : (
          <DropdownMenuItem
            data-forca-panel-button=""
            onSelect={() =>
              fixWithAgentOrWarn({ id: browserTabId, worktreeId }, browserPageId, null)
            }
          >
            <Sparkles />
            {t('fleet.pageErrors.fixWithAgent', 'Fix with agent')}
          </DropdownMenuItem>
        )}
      </div>
    </div>
  )
}
