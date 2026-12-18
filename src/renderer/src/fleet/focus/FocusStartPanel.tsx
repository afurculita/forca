import { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { useTranslate } from '@/i18n/use-translate'
import {
  FOCUS_LENGTHS,
  FOCUS_MOOD_PRESETS,
  FOCUS_MOODS,
  type FocusMood
} from '../../../../shared/fleet/focus/focus-session'
import { useFocus } from './focus-store'
import { useFocusSites } from './focus-sites-store'
import { MOOD_SYMBOL, moodGradient, moodName } from './focus-look'
import { parkOtherTabs, parkableTabCount } from './focus-park'
import { FocusSoundPicker } from './FocusSoundPicker'
import { FocusMoodCalmLine } from './FocusMoodCalmLine'

/** Pick a mood, a length and what the session is for, then Start. Enter in the task field starts. */
export function FocusStartPanel(): React.JSX.Element {
  const t = useTranslate()
  const lastMood = useFocus((state) => state.lastMood)
  const lastMinutes = useFocus((state) => state.lastMinutes)
  const start = useFocus((state) => state.start)
  const soundByMood = useFocus((state) => state.soundByMood)
  const [mood, setMood] = useState<FocusMood>(lastMood)
  const [minutes, setMinutes] = useState(lastMinutes)
  const [task, setTask] = useState('')
  const [quietAgents, setQuietAgents] = useState(FOCUS_MOOD_PRESETS[lastMood].quietAgents)
  const [blockSites, setBlockSites] = useState(FOCUS_MOOD_PRESETS[lastMood].blockSites)
  const [locked, setLocked] = useState(false)
  const [sound, setSound] = useState(soundByMood[lastMood] ?? 'off')
  // Counted once, as the popover opens: what is open in the background does not change under it.
  const [parkable] = useState(parkableTabCount)
  const [park, setPark] = useState(false)
  const focusRuleCount = useFocusSites(
    (state) => Object.values(state.rules).filter((rule) => rule.mode === 'focus').length
  )
  const lengths = [...new Set<number>([...FOCUS_LENGTHS, FOCUS_MOOD_PRESETS[mood].minutes])].sort(
    (a, b) => a - b
  )

  const pickMood = (next: FocusMood): void => {
    setMood(next)
    setMinutes(FOCUS_MOOD_PRESETS[next].minutes)
    setQuietAgents(FOCUS_MOOD_PRESETS[next].quietAgents)
    setBlockSites(FOCUS_MOOD_PRESETS[next].blockSites)
    setSound(soundByMood[next] ?? 'off')
  }
  const begin = (): void => {
    if (park && parkable > 0) {
      parkOtherTabs()
    }
    start({ mood, minutes, task, quietAgents, blockSites, locked: blockSites && locked, sound })
  }

  return (
    <div className="flex flex-col gap-2.5" data-forca-focus-start="">
      <div className="grid grid-cols-2 gap-1.5">
        {FOCUS_MOODS.map((option) => (
          <button
            key={option}
            type="button"
            style={moodGradient(option)}
            data-selected={option === mood ? '' : undefined}
            data-forca-focus-mood={option}
            aria-pressed={option === mood}
            onClick={() => pickMood(option)}
          >
            <div className="text-[12px] font-bold">
              {MOOD_SYMBOL[option]} {moodName(option)}
            </div>
            <div className="text-[10.5px] opacity-90">
              {t('fleet.focus.moodMinutes', '{{minutes}} min', {
                minutes: FOCUS_MOOD_PRESETS[option].minutes
              })}
              {' · '}
              {FOCUS_MOOD_PRESETS[option].quietAgents
                ? t('fleet.focus.agentsQuietShort', 'agents quiet')
                : t('fleet.focus.agentsOnShort', 'agents on')}
            </div>
          </button>
        ))}
      </div>
      <FocusMoodCalmLine mood={mood} />
      <input
        autoFocus
        value={task}
        onChange={(event) => setTask(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault()
            begin()
          }
        }}
        placeholder={t('fleet.focus.taskPlaceholder', 'What are you working on? (optional)')}
        className="h-8 rounded-md border border-input bg-transparent px-2 text-[12px] outline-none focus-visible:ring-1 focus-visible:ring-ring"
        data-forca-focus-task=""
      />
      <div className="flex items-center gap-1">
        {lengths.map((length) => (
          <button
            key={length}
            type="button"
            className="h-6 rounded-full border border-border px-2.5 text-[11px] tabular-nums"
            style={length === minutes ? moodGradient(mood) : undefined}
            aria-pressed={length === minutes}
            data-forca-focus-length={length}
            onClick={() => setMinutes(length)}
          >
            {length}
          </button>
        ))}
        <span className="ml-1 text-[11px] text-muted-foreground">
          {t('fleet.focus.minutesUnit', 'min')}
        </span>
      </div>
      <label className="flex items-center justify-between gap-2 text-[12px]">
        <span>
          {t('fleet.focus.blockSites', 'Block distracting sites ({{number}})', {
            number: focusRuleCount
          })}
        </span>
        <Switch
          size="compact"
          checked={blockSites}
          onCheckedChange={setBlockSites}
          data-forca-focus-block-sites=""
        />
      </label>
      {blockSites && (
        <label className="flex items-center justify-between gap-2 text-[12px]">
          <span>{t('fleet.focus.lock', 'Lock until the focus time ends')}</span>
          <Switch
            size="compact"
            checked={locked}
            onCheckedChange={setLocked}
            data-forca-focus-lock=""
          />
        </label>
      )}
      <label className="flex items-center justify-between gap-2 text-[12px]">
        <span>{t('fleet.focus.quietAgents', 'Hold agent pings until the break')}</span>
        <Switch
          size="compact"
          checked={quietAgents}
          onCheckedChange={setQuietAgents}
          data-forca-focus-quiet=""
        />
      </label>
      <p className="text-[11px] leading-snug text-muted-foreground">
        {t(
          'fleet.focus.quietHint',
          'An agent asking you something shows only as a count on the pill.'
        )}
      </p>
      <FocusSoundPicker mood={mood} sound={sound} onPick={setSound} />
      {parkable > 0 ? (
        <label className="flex items-center justify-between gap-2 text-[12px]">
          <span>
            {t('fleet.focus.parkTabs', 'Park tabs not on screen ({{number}})', {
              number: parkable
            })}
          </span>
          <Switch
            size="compact"
            checked={park}
            onCheckedChange={setPark}
            data-forca-focus-park=""
          />
        </label>
      ) : null}
      <button
        type="button"
        className="h-8 rounded-md text-[12px] font-semibold"
        style={moodGradient(mood)}
        onClick={begin}
        data-forca-focus-begin=""
      >
        {t('fleet.focus.start', 'Start {{mood}}', { mood: moodName(mood) })}
      </button>
    </div>
  )
}
