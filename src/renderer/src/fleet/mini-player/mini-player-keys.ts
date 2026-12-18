// Forca fork: the mini player's keys (fleet/plans/media-player.md, step 4), as a pure function so
// they can be tested. Space plays or pauses; ← → jump 5 s; ↑ ↓ change the volume; < > change the
// speed; C subtitles; M mute; N next.
import {
  MINI_PLAYER_RATES,
  type MiniPlayerCommand,
  type MiniPlayerState
} from '../../../../shared/fleet/mini-player/mini-player'

export type MiniKey = { key: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean }

export function stepRate(rate: number, step: 1 | -1): number {
  const rates: readonly number[] = MINI_PLAYER_RATES
  if (step > 0) {
    return rates.find((value) => value > rate + 0.01) ?? rates.at(-1) ?? 1
  }
  return rates.toReversed().find((value) => value < rate - 0.01) ?? rates.at(0) ?? 1
}

export function miniKeyCommand(event: MiniKey, state: MiniPlayerState): MiniPlayerCommand | null {
  if (event.metaKey || event.ctrlKey || event.altKey) {
    return null
  }
  switch (event.key) {
    case ' ':
    case 'k':
    case 'K':
      return { type: 'toggle' }
    case 'ArrowLeft':
      return { type: 'seekBy', seconds: -5 }
    case 'ArrowRight':
      return { type: 'seekBy', seconds: 5 }
    case 'ArrowUp':
      return { type: 'volume', volume: Math.min(1, state.volume + 0.1) }
    case 'ArrowDown':
      return { type: 'volume', volume: Math.max(0, state.volume - 0.1) }
    case '<':
      return { type: 'rate', rate: stepRate(state.rate, -1) }
    case '>':
      return { type: 'rate', rate: stepRate(state.rate, 1) }
    case 'c':
    case 'C':
      return state.captions === null ? null : { type: 'captions' }
    case 'm':
    case 'M':
      return { type: 'mute', muted: !state.muted }
    case 'n':
    case 'N':
      return state.hasNext ? { type: 'next' } : null
  }
  return null
}
