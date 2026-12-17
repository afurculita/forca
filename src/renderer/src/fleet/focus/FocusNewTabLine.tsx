// Forca fork: the running session on the new tab page (fleet/plans/focus-tools.md, step 4), like
// Momentum's one focus: the mood, the task and the time left. A click opens the Focus popover.
// Nothing shows without a session.
import { useTranslate } from '@/i18n/use-translate'
import {
  focusPhaseAt,
  focusPhaseLeftMs,
  formatFocusClock
} from '../../../../shared/fleet/focus/focus-session'
import { MOOD_SYMBOL, moodGradient, moodName } from './focus-look'
import { useFocus } from './focus-store'
import { useFocusNow } from './use-focus-now'

export function FocusNewTabLine(): React.JSX.Element | null {
  const t = useTranslate()
  const session = useFocus((state) => state.session)
  const now = useFocusNow()
  if (!session) {
    return null
  }
  const phase = focusPhaseAt(session, now)
  if (phase === 'over') {
    return null
  }
  const left = formatFocusClock(focusPhaseLeftMs(session, now))
  return (
    <button
      type="button"
      className="mx-auto flex max-w-full items-center gap-2.5 rounded-full px-4 py-2 text-[13px] font-semibold shadow-sm"
      style={moodGradient(session.mood)}
      onClick={() => useFocus.getState().setPopoverOpen(true)}
      data-forca-focus-newtab={phase}
    >
      <span aria-hidden>{MOOD_SYMBOL[session.mood]}</span>
      <span className="truncate">
        {session.task
          ? t('fleet.focus.newTabTask', '{{mood}}: {{task}}', {
              mood: moodName(session.mood),
              task: session.task
            })
          : moodName(session.mood)}
      </span>
      <span className="opacity-80">
        {phase === 'focus'
          ? t('fleet.focus.newTabLeft', '{{clock}} left', { clock: left })
          : t('fleet.focus.newTabBreak', 'Break · {{clock}} left', { clock: left })}
      </span>
    </button>
  )
}
