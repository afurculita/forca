// Forca fork: the break card (fleet/plans/focus-tools.md). When a session's focus time ends it
// shows what the held agent notices were, each a link to its chat, and how to go on.
import { useEffect } from 'react'
import { X } from 'lucide-react'
import { activateWorktreeAgentPane } from '@/components/sidebar/workspace-card/activity/use-worktree-agent-activation'
import { useTranslate } from '@/i18n/use-translate'
import { parsePaneKey } from '../../../../shared/workspace-layout/stable-pane-id'
import {
  focusPhaseAt,
  focusPhaseLeftMs,
  formatFocusClock,
  type FocusHeldKind,
  type FocusHeldNotice
} from '../../../../shared/fleet/focus/focus-session'
import { heldNoticesInOrder, useFocus } from './focus-store'
import { MOOD_SYMBOL, moodGradient, moodName } from './focus-look'
import { useFocusNow } from './use-focus-now'
import { useFocusEndNotice } from './use-focus-end-notice'
import { startFocusBlocksSync } from './focus-blocks-sync'
import { startFocusBudgetMeter } from './focus-budget-meter'
import { startCalmPagesCss } from './calm-pages-css'
import { startFocusSoundPlayer } from './focus-sound-player'
import { FocusPage } from './FocusPage'
import { FocusParkedTabs } from './FocusParkedTabs'
import './focus.css'

const DOT: Record<FocusHeldKind, string> = {
  question: '#8b7cff',
  done: '#3ccf6e',
  failed: '#ff5f6d',
  bell: '#ffb02e'
}

function openNotice(notice: FocusHeldNotice): void {
  const pane = notice.paneKey ? parsePaneKey(notice.paneKey) : null
  if (notice.worktreeId && notice.paneKey && pane) {
    activateWorktreeAgentPane(notice.worktreeId, pane.tabId, notice.paneKey)
  }
}

function clockOf(at: number): string {
  return new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function ForcaFocusHost(): React.JSX.Element | null {
  const t = useTranslate()
  const session = useFocus((state) => state.session)
  const held = useFocus((state) => state.held)
  const hiddenFor = useFocus((state) => state.cardHiddenFor)
  const end = useFocus((state) => state.end)
  const startNext = useFocus((state) => state.startNext)
  const hideCard = useFocus((state) => state.hideCard)
  const now = useFocusNow()
  useFocusEndNotice()
  // Site rules: keep the browser's blocked list in step and count time on budget sites.
  useEffect(() => {
    const stopSync = startFocusBlocksSync()
    const stopMeter = startFocusBudgetMeter()
    // Calm pages: their hide rules in every open page of a calm site.
    const stopCalm = startCalmPagesCss()
    // The session's sound, in one window at a time.
    const stopSound = startFocusSoundPlayer()
    return () => {
      stopSound()
      stopSync()
      stopMeter()
      stopCalm()
    }
  }, [])
  if (!session || hiddenFor === session.id) {
    return <FocusPage />
  }
  const phase = focusPhaseAt(session, now)
  if (phase === 'focus') {
    return <FocusPage />
  }
  const notices = heldNoticesInOrder(held)
  const kindText = (kind: FocusHeldKind): string =>
    kind === 'question'
      ? t('fleet.focus.kindQuestion', 'asks you something')
      : kind === 'failed'
        ? t('fleet.focus.kindFailed', 'stopped with an error')
        : kind === 'bell'
          ? t('fleet.focus.kindBell', 'wants a look')
          : t('fleet.focus.kindDone', 'finished')

  return (
    <>
      <FocusPage />
      <div
        role="dialog"
        aria-label={t('fleet.focus.breakTitle', '{{minutes}} minutes of {{mood}}', {
          minutes: session.minutes,
          mood: moodName(session.mood)
        })}
        data-forca-focus-rise=""
        className="fixed left-1/2 top-1/2 z-50 w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-popover/90 p-4 text-popover-foreground shadow-2xl backdrop-blur-xl"
        data-forca-focus-break={phase}
      >
        <button
          type="button"
          className="absolute right-2.5 top-2.5 rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          aria-label={t('fleet.focus.hideCard', 'Hide')}
          onClick={hideCard}
        >
          <X size={13} />
        </button>
        <div className="flex items-center gap-2.5 pr-6">
          <div
            className="grid size-8 flex-none place-items-center rounded-lg text-[14px] font-bold"
            style={moodGradient(session.mood)}
          >
            {MOOD_SYMBOL[session.mood]}
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] font-bold">
              {t('fleet.focus.breakTitle', '{{minutes}} minutes of {{mood}}', {
                minutes: session.minutes,
                mood: moodName(session.mood)
              })}
            </div>
            <div className="text-[11.5px] text-muted-foreground">
              {phase === 'break'
                ? t('fleet.focus.breakLeft', 'Break · {{clock}} left', {
                    clock: formatFocusClock(focusPhaseLeftMs(session, now))
                  })
                : t('fleet.focus.breakOver', 'Break is over')}
            </div>
          </div>
        </div>
        <div className="mt-3 text-[11.5px] text-muted-foreground">
          {!session.quietAgents
            ? t('fleet.focus.notHeld', 'Agent pings were not held this time.')
            : notices.length === 0
              ? t('fleet.focus.noNews', 'No agent news while you focused.')
              : t('fleet.focus.whileYouFocused', 'While you focused:')}
        </div>
        {notices.length > 0 && (
          <div className="scrollbar-sleek mt-1.5 flex max-h-56 flex-col gap-1 overflow-y-auto">
            {notices.map((notice, index) => (
              <button
                key={notice.id}
                type="button"
                data-forca-focus-rise=""
                className="flex items-center gap-2 rounded-lg bg-muted/60 px-2.5 py-1.5 text-left text-[12px] hover:bg-accent hover:text-accent-foreground"
                style={{ animationDelay: `${index * 60}ms` }}
                onClick={() => openNotice(notice)}
                data-forca-focus-notice={notice.kind}
              >
                <span
                  className="size-2 flex-none rounded-full"
                  style={{ background: DOT[notice.kind], boxShadow: `0 0 6px ${DOT[notice.kind]}` }}
                />
                <span className="min-w-0 truncate font-medium">{notice.title}</span>
                <span className="flex-none text-muted-foreground">{kindText(notice.kind)}</span>
                <span className="ml-auto flex-none tabular-nums text-muted-foreground">
                  {clockOf(notice.at)}
                </span>
              </button>
            ))}
          </div>
        )}
        <div className="mt-3 empty:hidden">
          <FocusParkedTabs compact />
        </div>
        <div className="mt-3.5 flex justify-end gap-2">
          <button
            type="button"
            className="h-8 rounded-md border border-border px-3 text-[12px]"
            onClick={end}
            data-forca-focus-end=""
          >
            {t('fleet.focus.done', 'Done for now')}
          </button>
          <button
            type="button"
            className="h-8 rounded-md px-3 text-[12px] font-semibold"
            style={moodGradient(session.mood)}
            onClick={startNext}
            data-forca-focus-next=""
          >
            {t('fleet.focus.next', 'Next {{minutes}} min', { minutes: session.minutes })}
          </button>
        </div>
      </div>
    </>
  )
}
