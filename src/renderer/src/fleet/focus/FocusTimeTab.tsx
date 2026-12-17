// Forca fork: the Focus page's Time tab (fleet/plans/focus-tools.md, step 4, variant A): a day's
// focus as a ribbon by mood, the last 7 days, time per site and the reasons given for opening a
// blocked site. Plain facts, no scores. Everything here stays on this Mac.
import { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { useTranslate } from '@/i18n/use-translate'
import {
  focusDayStart,
  focusMsByMood,
  focusSegmentsForDay,
  focusTotalMs,
  formatFocusDuration,
  lastFocusDays
} from '../../../../shared/fleet/focus/focus-log'
import { FOCUS_MOOD_PRESETS, FOCUS_MOODS } from '../../../../shared/fleet/focus/focus-session'
import { focusDayKey, focusSiteMatches } from '../../../../shared/fleet/focus/focus-sites'
import { calmSiteOfUrl } from '../../../../shared/fleet/focus/calm-rules'
import { FocusDayRibbon } from './FocusDayRibbon'
import { useCalmSwitches } from './calm-store'
import { moodName } from './focus-look'
import { useFocusLog } from './focus-log-store'
import { useFocusSites } from './focus-sites-store'
import { useFocus } from './focus-store'

const TOP_SITES = 8

function Stat({ value, label, tone }: { value: string; label: string; tone?: 'amber' }) {
  return (
    <div>
      <div
        className="text-[20px] leading-tight font-extrabold"
        data-forca-focus-stat-tone={tone}
        data-forca-focus-stat={label}
      >
        {value}
      </div>
      <div className="text-[10.5px] text-muted-foreground">{label}</div>
    </div>
  )
}

export function FocusTimeTab({ now }: { now: number }): React.JSX.Element {
  const t = useTranslate()
  const session = useFocus((state) => state.session)
  const sessions = useFocusLog((state) => state.sessions)
  const siteTime = useFocusLog((state) => state.siteTime)
  const countTime = useFocusLog((state) => state.countTime)
  const reasons = useFocusSites((state) => state.reasons)
  const rules = useFocusSites((state) => state.rules)
  const usage = useFocusSites((state) => state.usage)
  const calm = useCalmSwitches()
  const days = lastFocusDays(now, 7)
  const today = days.at(-1) ?? focusDayKey(now)
  const [day, setDay] = useState(today)
  const entries = Object.values(sessions)
  const segmentsOf = (key: string) => focusSegmentsForDay(entries, session, now, key)
  const segments = segmentsOf(day)
  const byMood = focusMsByMood(segments)
  const dayStart = focusDayStart(day)
  const dayEnd = new Date(dayStart).setDate(new Date(dayStart).getDate() + 1)
  const dayReasons = Object.values(reasons)
    .filter((reason) => reason.at >= dayStart && reason.at < dayEnd)
    .sort((a, b) => a.at - b.at)
  const weekMs = days.map((key) => focusTotalMs(segmentsOf(key)))
  const weekMax = Math.max(1, ...weekMs)
  const sites = Object.entries(siteTime[day] ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, TOP_SITES)
  const siteMax = Math.max(1, ...sites.map(([, seconds]) => seconds))
  const clock = (at: number): string =>
    new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="flex flex-col gap-4" data-forca-focus-time="">
      <div className="flex gap-6">
        <Stat
          value={formatFocusDuration(focusTotalMs(segments))}
          label={
            day === today
              ? t('fleet.focus.focusedToday', 'focused today')
              : t('fleet.focus.focusedThatDay', 'focused that day')
          }
        />
        <Stat value={String(segments.length)} label={t('fleet.focus.sessions', 'sessions')} />
        <Stat
          value={String(dayReasons.length)}
          label={t('fleet.focus.openedAnyway', 'opened anyway')}
          tone="amber"
        />
      </div>
      <FocusDayRibbon day={day} segments={segments} openedAt={dayReasons.map((r) => r.at)} />
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
        {FOCUS_MOODS.filter((mood) => byMood[mood] > 0).map((mood) => (
          <span key={mood} className="flex items-center gap-1.5">
            <b
              className="inline-block size-2.5 rounded-[3px]"
              style={{ background: FOCUS_MOOD_PRESETS[mood].colors[1] }}
            />
            {moodName(mood)} {formatFocusDuration(byMood[mood])}
          </span>
        ))}
      </div>

      <div className="flex items-end gap-1.5" data-forca-focus-week="">
        {days.map((key, index) => (
          <button
            key={key}
            type="button"
            onClick={() => setDay(key)}
            aria-pressed={key === day}
            className="flex w-10 flex-col items-center gap-1 rounded-md py-1 text-[10px] text-muted-foreground hover:bg-accent aria-pressed:bg-accent aria-pressed:text-foreground"
            data-forca-focus-day={key}
          >
            <span className="flex h-10 items-end">
              <span
                className="w-3 rounded-sm"
                data-forca-focus-week-bar=""
                style={{ height: `${Math.max(2, ((weekMs[index] ?? 0) / weekMax) * 40)}px` }}
              />
            </span>
            {new Date(focusDayStart(key)).toLocaleDateString([], { weekday: 'short' })}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold">
            {t('fleet.focus.timeOnSites', 'Time on sites')}
          </span>
          <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
            {t('fleet.focus.countTime', 'Count time on sites')}
            <Switch
              size="compact"
              checked={countTime}
              onCheckedChange={(on) => useFocusLog.getState().setCountTime(on)}
              data-forca-focus-count-time=""
            />
          </label>
        </div>
        {sites.length === 0 ? (
          <p className="text-[11.5px] text-muted-foreground">
            {t('fleet.focus.noSiteTime', 'No time on sites yet that day.')}
          </p>
        ) : (
          sites.map(([site, seconds]) => {
            const budget = Object.values(rules).find(
              (rule) => rule.mode === 'budget' && focusSiteMatches(rule.site, `https://${site}/`)
            )
            const calmSite = calmSiteOfUrl(`https://${site}/`)
            const used = budget ? Math.round((usage[day]?.[budget.id] ?? 0) / 60) : 0
            return (
              <div
                key={site}
                className="flex items-center gap-2 text-[11.5px]"
                data-forca-focus-site-time={site}
              >
                <span className="w-36 truncate">{site}</span>
                <i
                  className="block h-[7px] rounded-full"
                  data-forca-focus-site-bar={budget ? 'budget' : 'plain'}
                  style={{ width: `${Math.max(4, (seconds / siteMax) * 160)}px` }}
                />
                <span className="text-muted-foreground">
                  {budget
                    ? t('fleet.focus.budgetUsed', '{{used}} of {{minutes}} min', {
                        used,
                        minutes: budget.minutes
                      })
                    : formatFocusDuration(seconds * 1000)}
                  {calmSite && calm[calmSite.id] ? ` · ${t('fleet.focus.calmOn', 'calm on')}` : ''}
                </span>
              </div>
            )
          })
        )}
      </div>

      {dayReasons.length > 0 ? (
        <div className="flex flex-col gap-1 text-[11.5px]" data-forca-focus-reasons="">
          <span className="text-[12px] font-semibold">
            {t('fleet.focus.reasonsTitle', 'Opened anyway')}
          </span>
          {dayReasons.map((reason) => (
            <span key={reason.at} className="text-muted-foreground">
              {`${reason.site}: “${reason.reason}” (${clock(reason.at)})`}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  )
}
