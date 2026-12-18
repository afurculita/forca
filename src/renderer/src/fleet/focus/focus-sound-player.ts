// Forca fork: plays the session's sound during its focus time (fleet/plans/focus-tools.md, step 5).
// Every window runs this, but a Web Lock lets only one of them play at a time; when that window
// closes, the next one takes over. The sound fades in and out, and stops for the break. One timer
// waits for the focus time to end; nothing ticks. While a page plays video or sound, the Focus
// sound goes down, and comes back when it stops (fleet/plans/media-player.md, step 5, 2C).
import {
  focusEndsAt,
  focusPhaseAt,
  type FocusSound
} from '../../../../shared/fleet/focus/focus-session'
import { useNowPlaying } from '../now-playing/now-playing-store'
import type { NowPlayingEntry } from '../now-playing/now-playing-model'
import { focusNoise } from './focus-noise'
import { useFocus } from './focus-store'
import { useFocusSoundPause } from './focus-sound-pause'

const LOCK = 'forca.focus.sound'
const LOOP_SECONDS = 12
const FADE_SECONDS = 1.2

type Playing = { sound: Exclude<FocusSound, 'off'>; source: AudioBufferSourceNode; gain: GainNode }

/** How loud the Focus sound stays while a page plays: a quarter. */
const DUCKED = 0.25

/** The volume slider is a loudness feel, not a raw gain: low settings stay quiet. */
function gainFor(volume: number, ducked: boolean): number {
  return volume * volume * 0.6 * (ducked ? DUCKED : 1)
}

/** A page plays (not paused) right now. */
export function pagePlays(byPage: Record<string, NowPlayingEntry>): boolean {
  return Object.values(byPage).some((entry) => !entry.paused && !entry.ended)
}

/** What should play now, or null. */
function wanted(now: number): Exclude<FocusSound, 'off'> | null {
  const { session } = useFocus.getState()
  if (!session || session.sound === 'off' || focusPhaseAt(session, now) !== 'focus') {
    return null
  }
  if (useFocusSoundPause.getState().pausedFor === session.id) {
    return null
  }
  return session.sound
}

export function startFocusSoundPlayer(): () => void {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
  let context: AudioContext | null = null
  const buffers = new Map<string, AudioBuffer>()
  let playing: Playing | null = null
  let held: (() => void) | null = null
  let asking: AbortController | null = null
  let timer: ReturnType<typeof setTimeout> | null = null

  const mark = (sound: string | null): void => {
    // For tests and the inspector: what this window plays now.
    if (sound) {
      document.documentElement.dataset.forcaFocusSound = sound
    } else {
      delete document.documentElement.dataset.forcaFocusSound
    }
  }

  const fadeOut = (): void => {
    if (!playing || !context) {
      return
    }
    const { source, gain } = playing
    gain.gain.setTargetAtTime(0, context.currentTime, FADE_SECONDS / 4)
    source.stop(context.currentTime + FADE_SECONDS)
    playing = null
    mark(null)
    delete document.documentElement.dataset.forcaFocusDucked
  }

  const play = (sound: Exclude<FocusSound, 'off'>): void => {
    const volume = useFocus.getState().volume
    const ducked = pagePlays(useNowPlaying.getState().byPage)
    // For tests and the inspector: whether the sound is turned down for a page.
    document.documentElement.dataset.forcaFocusDucked = ducked ? 'true' : 'false'
    if (playing?.sound === sound) {
      if (context) {
        // Slower when ducking, so the sound fades under the page instead of cutting out.
        playing.gain.gain.setTargetAtTime(gainFor(volume, ducked), context.currentTime, 0.4)
      }
      return
    }
    fadeOut()
    context ??= new AudioContext()
    let buffer = buffers.get(sound)
    if (!buffer) {
      const samples = focusNoise(sound, context.sampleRate, LOOP_SECONDS)
      buffer = context.createBuffer(1, samples.length, context.sampleRate)
      buffer.copyToChannel(samples, 0)
      buffers.set(sound, buffer)
    }
    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const gain = context.createGain()
    gain.gain.value = 0
    gain.gain.setTargetAtTime(gainFor(volume, ducked), context.currentTime, FADE_SECONDS / 4)
    source.connect(gain).connect(context.destination)
    source.start()
    void context.resume().catch(() => undefined)
    playing = { sound, source, gain }
    mark(sound)
  }

  const release = (): void => {
    fadeOut()
    asking?.abort()
    asking = null
    held?.()
    held = null
  }

  const sync = (): void => {
    const now = Date.now()
    const sound = wanted(now)
    if (!sound) {
      release()
    } else if (held) {
      play(sound)
    } else if (!asking) {
      if (!locks) {
        // No Web Locks: this window just plays.
        held = () => undefined
        play(sound)
      } else {
        const controller = new AbortController()
        asking = controller
        void locks
          .request(LOCK, { signal: controller.signal }, () => {
            asking = null
            return new Promise<void>((resolve) => {
              held = resolve
              const next = wanted(Date.now())
              if (next) {
                play(next)
              } else {
                release()
              }
            })
          })
          .catch(() => undefined)
      }
    }
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    const { session } = useFocus.getState()
    if (sound && session) {
      // Stop when the focus time ends.
      timer = setTimeout(sync, Math.max(250, focusEndsAt(session) - now + 100))
    }
  }

  sync()
  const stop = useFocus.subscribe((state, before) => {
    if (state.session !== before.session || state.volume !== before.volume) {
      sync()
    }
  })
  const stopPause = useFocusSoundPause.subscribe(sync)
  let ducked = pagePlays(useNowPlaying.getState().byPage)
  const stopDuck = useNowPlaying.subscribe((state) => {
    const next = pagePlays(state.byPage)
    if (next !== ducked) {
      ducked = next
      sync()
    }
  })
  return () => {
    stop()
    stopPause()
    stopDuck()
    if (timer !== null) {
      clearTimeout(timer)
    }
    release()
    void context?.close().catch(() => undefined)
    context = null
  }
}
