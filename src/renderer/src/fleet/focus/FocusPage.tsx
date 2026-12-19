// Forca fork: the Focus page (fleet/plans/focus-tools.md, step 4): Now, Rules and Time in one
// window over the app, opened from the Focus popover. Now holds the session and parked tabs, Rules
// the distracting sites and calm pages (the same lists as the popover), Time the day and the week.
import { useTranslate } from '@/i18n/use-translate'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { focusDayKey, focusLockedAt } from '../../../../shared/fleet/focus/focus-sites'
import {
  formatFocusDuration,
  focusSegmentsForDay,
  focusTotalMs
} from '../../../../shared/fleet/focus/focus-log'
import { FocusCalmPanel } from './FocusCalmPanel'
import { FocusParkedTabs } from './FocusParkedTabs'
import { FocusRunningPanel } from './FocusRunningPanel'
import { FocusSitesPanel } from './FocusSitesPanel'
import { FocusStartPanel } from './FocusStartPanel'
import { FocusTimeTab } from './FocusTimeTab'
import { openFocusPage } from './focus-actions'
import { useFocusLog } from './focus-log-store'
import { useFocus, type FocusPageTab } from './focus-store'
import { useFocusNow } from './use-focus-now'

function NowTab({
  now,
  onTab
}: {
  now: number
  onTab: (tab: FocusPageTab) => void
}): React.JSX.Element {
  const t = useTranslate()
  const session = useFocus((state) => state.session)
  const sessions = useFocusLog((state) => state.sessions)
  const today = focusSegmentsForDay(Object.values(sessions), session, now, focusDayKey(now))
  return (
    <div className="grid grid-cols-[300px_1fr] gap-6" data-forca-focus-now="">
      <div className="rounded-lg border border-border p-3">
        {session ? <FocusRunningPanel session={session} now={now} /> : <FocusStartPanel />}
      </div>
      <div className="flex flex-col gap-4">
        <button
          type="button"
          className="flex flex-col items-start rounded-lg border border-border p-3 text-left hover:bg-accent"
          onClick={() => onTab('time')}
          data-forca-focus-today=""
        >
          <span className="text-[20px] leading-tight font-extrabold">
            {formatFocusDuration(focusTotalMs(today))}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {t('fleet.focus.todaySummary', 'focused today · sessions: {{number}}', {
              number: today.length
            })}
          </span>
        </button>
        <FocusParkedTabs />
      </div>
    </div>
  )
}

/** Now, Rules and Time as tab buttons. */
export function FocusPageTabs({
  tab,
  onTab
}: {
  tab: FocusPageTab
  onTab: (tab: FocusPageTab) => void
}): React.JSX.Element {
  const t = useTranslate()
  const tabs: { id: FocusPageTab; label: string }[] = [
    { id: 'now', label: t('fleet.focus.pageNow', 'Now') },
    { id: 'rules', label: t('fleet.focus.pageRules', 'Rules') },
    { id: 'time', label: t('fleet.focus.pageTime', 'Time') }
  ]
  return (
    <div className="flex gap-1 rounded-md bg-muted p-0.5" role="tablist">
      {tabs.map((entry) => (
        <button
          key={entry.id}
          type="button"
          role="tab"
          aria-selected={entry.id === tab}
          className="rounded px-3 py-1 text-[12px] text-muted-foreground aria-selected:bg-background aria-selected:text-foreground aria-selected:shadow-sm"
          onClick={() => onTab(entry.id)}
          data-forca-focus-page-tab={entry.id}
        >
          {entry.label}
        </button>
      ))}
    </div>
  )
}

/** The open tab's content; the Focus window and a Focus page tab (FOR-430) both show it. */
export function FocusPageBody({
  tab,
  onTab
}: {
  tab: FocusPageTab
  onTab: (tab: FocusPageTab) => void
}): React.JSX.Element {
  const session = useFocus((state) => state.session)
  const now = useFocusNow()
  return (
    <>
      {tab === 'now' ? <NowTab now={now} onTab={onTab} /> : null}
      {tab === 'rules' ? (
        <div className="grid grid-cols-2 gap-6">
          <FocusSitesPanel locked={focusLockedAt(session, now)} />
          <FocusCalmPanel />
        </div>
      ) : null}
      {tab === 'time' ? <FocusTimeTab now={now} /> : null}
    </>
  )
}

export function FocusPage(): React.JSX.Element | null {
  const t = useTranslate()
  const tab = useFocus((state) => state.pageTab)
  return (
    <Dialog open={tab !== null} onOpenChange={(open) => (open ? null : openFocusPage(null))}>
      {tab ? (
        <DialogContent
          className="sm:max-w-3xl"
          scrollable
          aria-describedby={undefined}
          data-forca-focus-page={tab}
        >
          <div className="flex items-center gap-4">
            <DialogTitle>{t('fleet.focus.pageTitle', 'Focus')}</DialogTitle>
            <FocusPageTabs tab={tab} onTab={openFocusPage} />
          </div>
          <div className="mt-2">
            <FocusPageBody tab={tab} onTab={openFocusPage} />
          </div>
        </DialogContent>
      ) : null}
    </Dialog>
  )
}
