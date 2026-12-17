// Forca fork: the card over a tab whose site focus blocks (fleet/plans/focus-tools.md, step 2,
// variant A). A slow orb breathes; "Open for 5 min…" asks why and waits one long breath first.
import { useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import {
  FOCUS_OPEN_ANYWAY_MINUTES,
  FOCUS_OPEN_ANYWAY_PAUSE_MS,
  type FocusBlock
} from '../../../../shared/fleet/focus/focus-sites'
import { FOCUS_MOOD_PRESETS, type FocusMood } from '../../../../shared/fleet/focus/focus-session'
import { useFocus } from './focus-store'
import { useFocusSites } from './focus-sites-store'
import { moodGradient, moodName } from './focus-look'
import { leaveBlockedPage } from './focus-site-actions'
import './focus-sites.css'

function clockOf(at: number): string {
  return new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

/** True once the pause has passed since asking began. One timer, no ticking: the bar is a CSS animation. */
function usePauseDone(asking: boolean): boolean {
  const [done, setDone] = useState(false)
  useEffect(() => {
    setDone(false)
    if (!asking) {
      return
    }
    const timer = setTimeout(() => setDone(true), FOCUS_OPEN_ANYWAY_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [asking])
  return done
}

export function FocusBlockedCard({
  pageId,
  block,
  locked
}: {
  pageId: string
  block: FocusBlock
  locked: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const session = useFocus((state) => state.session)
  const openAnyway = useFocusSites((state) => state.openAnyway)
  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState('')
  const pauseDone = usePauseDone(asking)
  const mood: FocusMood = session?.mood ?? 'deep'
  const [from, to] = FOCUS_MOOD_PRESETS[mood].colors
  const { rule, until } = block
  const reasons = [
    t('fleet.focus.reasonWork', 'Work link'),
    t('fleet.focus.reasonReply', 'Reply to someone'),
    t('fleet.focus.reasonBored', 'Just bored')
  ]

  const why =
    rule.mode === 'focus' && session && until !== null
      ? t('fleet.focus.blockedFocus', 'Back at {{time}}, when {{mood}} ends.', {
          time: clockOf(until),
          mood: moodName(session.mood)
        })
      : rule.mode === 'budget'
        ? t(
            'fleet.focus.blockedBudget',
            'Your {{minutes}} minutes for today are used. Back tomorrow.',
            {
              minutes: rule.minutes
            }
          )
        : t('fleet.focus.blockedAlways', 'You keep this site closed.')

  return (
    <div
      className="flex h-full w-full items-center justify-center bg-background p-6 text-foreground"
      style={{ backgroundImage: `radial-gradient(circle at 50% 40%, ${from}33, transparent 65%)` }}
      data-forca-focus-blocked={rule.mode}
    >
      <div className="flex w-full max-w-[340px] flex-col items-center gap-2 text-center">
        <div
          data-forca-focus-orb=""
          style={{
            background: `radial-gradient(circle, ${to}, ${from} 70%)`,
            boxShadow: `0 0 44px ${to}`
          }}
        />
        {!asking ? (
          <>
            <div className="mt-2 text-[15px] font-bold">
              {t('fleet.focus.blockedTitle', '{{site}} can wait', { site: rule.site })}
            </div>
            <div className="text-[12.5px] text-muted-foreground">{why}</div>
            {locked ? (
              <div className="mt-1 text-[11.5px] text-muted-foreground" data-forca-focus-locked="">
                {t('fleet.focus.lockedNote', 'This session is locked until its focus time ends.')}
              </div>
            ) : null}
            <div className="mt-2 flex gap-2">
              {!locked && (
                <button
                  type="button"
                  className="h-8 rounded-md border border-border px-3 text-[12px]"
                  onClick={() => setAsking(true)}
                  data-forca-focus-open-anyway=""
                >
                  {t('fleet.focus.openAnyway', 'Open for {{minutes}} min…', {
                    minutes: FOCUS_OPEN_ANYWAY_MINUTES
                  })}
                </button>
              )}
              <button
                type="button"
                className="h-8 rounded-md px-3 text-[12px] font-semibold"
                style={moodGradient(mood)}
                onClick={() => leaveBlockedPage(pageId)}
                data-forca-focus-back=""
              >
                {t('fleet.focus.backToWork', 'Back to work')}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="mt-2 text-[15px] font-bold">
              {t('fleet.focus.whyNow', 'Why {{site}}, right now?', { site: rule.site })}
            </div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {reasons.map((option) => (
                <button
                  key={option}
                  type="button"
                  className="h-6 rounded-full border border-border px-2.5 text-[11px]"
                  style={reason === option ? moodGradient(mood) : undefined}
                  onClick={() => setReason(option)}
                >
                  {option}
                </button>
              ))}
            </div>
            <input
              autoFocus
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t('fleet.focus.reasonPlaceholder', 'Or type a reason…')}
              className="h-8 w-full rounded-md border border-input bg-transparent px-2 text-[12px] outline-none focus-visible:ring-1 focus-visible:ring-ring"
              data-forca-focus-reason=""
            />
            <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full"
                data-forca-focus-pause-bar=""
                style={{
                  animationDuration: `${FOCUS_OPEN_ANYWAY_PAUSE_MS}ms`,
                  ...moodGradient(mood)
                }}
              />
            </div>
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {pauseDone
                  ? t('fleet.focus.pauseDone', 'Still want it?')
                  : t('fleet.focus.pauseWait', 'Take a breath first…')}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="h-8 rounded-md border border-border px-3 text-[12px]"
                  onClick={() => {
                    setAsking(false)
                    setReason('')
                  }}
                >
                  {t('fleet.focus.neverMind', 'Never mind')}
                </button>
                <button
                  type="button"
                  className="h-8 rounded-md px-3 text-[12px] font-semibold disabled:opacity-40"
                  style={moodGradient(mood)}
                  disabled={!pauseDone || !reason.trim()}
                  onClick={() => openAnyway(rule, reason.trim().slice(0, 200), Date.now())}
                  data-forca-focus-open-confirm=""
                >
                  {t('fleet.focus.openConfirm', 'Open for {{minutes}} min', {
                    minutes: FOCUS_OPEN_ANYWAY_MINUTES
                  })}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
