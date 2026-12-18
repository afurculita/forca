// Forca fork: the Focus sound in the "now playing" card (fleet/plans/media-player.md, step 5, 2C),
// so everything that makes noise is in one place. Play or pause, volume, and the session's time.
// The title opens the Focus popover.
import type React from 'react'
import { CloudRain, Pause, Play } from 'lucide-react'
import { Slider } from '@/components/ui/slider'
import { useTranslate } from '@/i18n/use-translate'
import {
  focusPhaseAt,
  focusPhaseLeftMs,
  type FocusSession,
  type FocusSound
} from '../../../../shared/fleet/focus/focus-session'
import { moodGradient, moodName } from '../focus/focus-look'
import { useFocus } from '../focus/focus-store'
import { useFocusSoundPause } from '../focus/focus-sound-pause'
import { useFocusNow } from '../focus/use-focus-now'

/** The Focus sound that plays (or is paused) now; null when there is none. */
export function useFocusSoundNow(): { session: FocusSession; paused: boolean } | null {
  const session = useFocus((state) => state.session)
  const pausedFor = useFocusSoundPause((state) => state.pausedFor)
  const now = useFocusNow()
  if (!session || session.sound === 'off' || focusPhaseAt(session, now) !== 'focus') {
    return null
  }
  return { session, paused: pausedFor === session.id }
}

export function soundName(t: ReturnType<typeof useTranslate>, sound: FocusSound): string {
  switch (sound) {
    case 'rain':
      return t('fleet.focus.soundRain', 'Rain')
    case 'brown':
      return t('fleet.focus.soundBrown', 'Brown noise')
    case 'white':
      return t('fleet.focus.soundWhite', 'White noise')
    case 'off':
      return t('fleet.focus.soundOff', 'Off')
  }
}

export function FocusSoundCard({
  session,
  paused,
  onOpened
}: {
  session: FocusSession
  paused: boolean
  onOpened: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const volume = useFocus((state) => state.volume)
  const now = useFocusNow()
  const minutes = Math.max(1, Math.ceil(focusPhaseLeftMs(session, now) / 60_000))
  const where = [
    t('fleet.nowPlaying.focus', 'Focus'),
    moodName(session.mood),
    t('fleet.nowPlaying.minutesLeft', '{{minutes}} min left', { minutes })
  ].join(' · ')
  const open = (): void => {
    useFocus.getState().setPopoverOpen(true)
    onOpened()
  }
  return (
    <div data-forca-now-playing className="flex flex-col gap-2" data-now-playing-focus>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={open}
          title={t('fleet.nowPlaying.openFocus', 'Open Focus')}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-0.5 text-left outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            className="grid size-11 shrink-0 place-items-center rounded-md text-foreground"
            style={moodGradient(session.mood)}
          >
            <CloudRain size={20} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] leading-tight font-medium text-foreground">
              {soundName(t, session.sound)}
            </span>
            <span className="block truncate text-[11px] text-muted-foreground">{where}</span>
          </span>
        </button>
        <button
          type="button"
          aria-label={
            paused ? t('fleet.nowPlaying.play', 'Play') : t('fleet.nowPlaying.pause', 'Pause')
          }
          title={paused ? t('fleet.nowPlaying.play', 'Play') : t('fleet.nowPlaying.pause', 'Pause')}
          onClick={() => useFocusSoundPause.getState().setPaused(session.id, !paused)}
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground/10 text-foreground outline-none hover:bg-foreground/15 focus-visible:ring-2 focus-visible:ring-ring"
        >
          {paused ? <Play size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
        </button>
      </div>
      <Slider
        min={0}
        max={100}
        step={5}
        value={[Math.round(volume * 100)]}
        onValueChange={(values) => useFocus.getState().setVolume((values[0] ?? 0) / 100)}
        thumbLabels={[t('fleet.focus.volume', 'Volume')]}
      />
    </div>
  )
}
