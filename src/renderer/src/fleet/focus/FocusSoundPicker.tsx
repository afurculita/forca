import { Slider } from '@/components/ui/slider'
import { useTranslate } from '@/i18n/use-translate'
import {
  FOCUS_SOUNDS,
  type FocusMood,
  type FocusSound
} from '../../../../shared/fleet/focus/focus-session'
import { useFocus } from './focus-store'
import { moodGradient } from './focus-look'

/** Off, Rain, Brown noise, White noise as chips, and a volume slider once a sound is on.
 *  The volume is one saved setting, so moving it here changes what is playing at once. */
export function FocusSoundPicker({
  mood,
  sound,
  onPick
}: {
  mood: FocusMood
  sound: FocusSound
  onPick: (sound: FocusSound) => void
}): React.JSX.Element {
  const t = useTranslate()
  const volume = useFocus((state) => state.volume)
  const setVolume = useFocus((state) => state.setVolume)
  const names: Record<FocusSound, string> = {
    off: t('fleet.focus.soundOff', 'Off'),
    rain: t('fleet.focus.soundRain', 'Rain'),
    brown: t('fleet.focus.soundBrown', 'Brown noise'),
    white: t('fleet.focus.soundWhite', 'White noise')
  }

  return (
    <div className="flex flex-col gap-1.5" data-forca-focus-sounds={sound}>
      <div className="flex flex-wrap items-center gap-1">
        <span className="mr-1 text-[12px]">{t('fleet.focus.sound', 'Sound')}</span>
        {FOCUS_SOUNDS.map((option) => (
          <button
            key={option}
            type="button"
            className="h-6 rounded-full border border-border px-2.5 text-[11px]"
            style={option === sound ? moodGradient(mood) : undefined}
            data-forca-focus-sound={option}
            aria-pressed={option === sound}
            onClick={() => onPick(option)}
          >
            {names[option]}
          </button>
        ))}
      </div>
      {sound !== 'off' && (
        <Slider
          className="my-1"
          min={0}
          max={100}
          step={5}
          value={[Math.round(volume * 100)]}
          onValueChange={(values) => setVolume((values[0] ?? 0) / 100)}
          thumbLabels={[t('fleet.focus.volume', 'Volume')]}
          data-forca-focus-volume={Math.round(volume * 100)}
        />
      )}
    </div>
  )
}
