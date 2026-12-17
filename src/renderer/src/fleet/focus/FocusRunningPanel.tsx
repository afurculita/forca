import { Switch } from '@/components/ui/switch'
import { useTranslate } from '@/i18n/use-translate'
import {
  focusEndsAt,
  focusPhaseAt,
  focusPhaseLeftMs,
  formatFocusClock,
  type FocusSession
} from '../../../../shared/fleet/focus/focus-session'
import { useFocus } from './focus-store'
import { MOOD_SYMBOL, moodGradient, moodName } from './focus-look'
import { FocusSoundPicker } from './FocusSoundPicker'

/** The session on now: time left, its task, the agent-quiet switch, and how to end it. */
export function FocusRunningPanel({
  session,
  now
}: {
  session: FocusSession
  now: number
}): React.JSX.Element {
  const t = useTranslate()
  const end = useFocus((state) => state.end)
  const startNext = useFocus((state) => state.startNext)
  const setQuietAgents = useFocus((state) => state.setQuietAgents)
  const setSound = useFocus((state) => state.setSound)
  const heldCount = useFocus((state) => Object.keys(state.held).length)
  const phase = focusPhaseAt(session, now)
  const clock = formatFocusClock(focusPhaseLeftMs(session, now))

  return (
    <div className="flex flex-col gap-2.5" data-forca-focus-running={phase}>
      <div
        className="rounded-xl px-3 py-2.5"
        data-forca-focus-break-look={phase === 'focus' ? undefined : ''}
        style={phase === 'focus' ? moodGradient(session.mood) : undefined}
      >
        <div className="text-[11px] font-semibold opacity-90">
          {phase === 'focus'
            ? `${MOOD_SYMBOL[session.mood]} ${moodName(session.mood)}`
            : phase === 'break'
              ? t('fleet.focus.breakLabel', 'Break')
              : t('fleet.focus.breakOver', 'Break is over')}
        </div>
        {phase !== 'over' && (
          <div className="text-[28px] font-extrabold leading-tight tabular-nums">{clock}</div>
        )}
        {session.task && <div className="truncate text-[11.5px] opacity-95">{session.task}</div>}
      </div>
      {phase === 'focus' ? (
        <>
          <label className="flex items-center justify-between gap-2 text-[12px]">
            <span>{t('fleet.focus.quietAgents', 'Hold agent pings until the break')}</span>
            <Switch
              size="compact"
              checked={session.quietAgents}
              onCheckedChange={setQuietAgents}
              data-forca-focus-quiet=""
            />
          </label>
          {session.quietAgents && (
            <p
              className="text-[11px] text-muted-foreground"
              data-forca-focus-held-count={heldCount}
            >
              {heldCount === 0
                ? t('fleet.focus.heldNone', 'No agent news held yet.')
                : t('fleet.focus.heldSome', 'Agent updates waiting for the break: {{number}}', {
                    number: heldCount
                  })}
            </p>
          )}
          <FocusSoundPicker mood={session.mood} sound={session.sound} onPick={setSound} />
          {session.locked ? (
            <p className="text-[11.5px] text-muted-foreground" data-forca-focus-locked="">
              {t('fleet.focus.lockedUntil', 'Locked until {{time}}.', {
                time: new Date(focusEndsAt(session)).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                })
              })}
            </p>
          ) : (
            <button
              type="button"
              className="h-8 rounded-md border border-border text-[12px]"
              onClick={end}
              data-forca-focus-end=""
            >
              {t('fleet.focus.end', 'End session')}
            </button>
          )}
        </>
      ) : (
        <div className="flex gap-2">
          <button
            type="button"
            className="h-8 flex-1 rounded-md border border-border text-[12px]"
            onClick={end}
            data-forca-focus-end=""
          >
            {t('fleet.focus.done', 'Done for now')}
          </button>
          <button
            type="button"
            className="h-8 flex-1 rounded-md text-[12px] font-semibold"
            style={moodGradient(session.mood)}
            onClick={startNext}
            data-forca-focus-next=""
          >
            {t('fleet.focus.next', 'Next {{minutes}} min', { minutes: session.minutes })}
          </button>
        </div>
      )}
    </div>
  )
}
