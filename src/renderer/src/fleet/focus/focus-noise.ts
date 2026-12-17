// Forca fork: the focus sounds, made from numbers (fleet/plans/focus-tools.md, step 5). Each fills a
// buffer once; the player loops it, so nothing runs on a timer and nothing is downloaded. The ends of
// each buffer are blended so the loop has no click.
import type { FocusSound } from '../../../../shared/fleet/focus/focus-session'

export type Random = () => number

/** A small seeded random, so tests get the same sound every time. */
export function seededRandom(seed: number): Random {
  let state = seed >>> 0 || 1
  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return (state >>> 0) / 4_294_967_296
  }
}

function white(random: Random): number {
  return random() * 2 - 1
}

/** Even hiss across all pitches. */
export function fillWhite(out: Float32Array, random: Random): void {
  for (let i = 0; i < out.length; i += 1) {
    out[i] = white(random) * 0.35
  }
}

/** Deep, soft rumble: each sample leans on the last one. */
export function fillBrown(out: Float32Array, random: Random): void {
  let last = 0
  for (let i = 0; i < out.length; i += 1) {
    last = (last + 0.02 * white(random)) / 1.02
    out[i] = last * 3.5
  }
}

/** Rain: soft pink noise for the shower, plus small drops that ring and fade. */
export function fillRain(out: Float32Array, random: Random, sampleRate: number): void {
  // Paul Kellet's pink noise filter.
  let b0 = 0
  let b1 = 0
  let b2 = 0
  let b3 = 0
  let b4 = 0
  let b5 = 0
  let b6 = 0
  let high = 0
  let previous = 0
  for (let i = 0; i < out.length; i += 1) {
    const w = white(random)
    b0 = 0.99886 * b0 + w * 0.0555179
    b1 = 0.99332 * b1 + w * 0.0750759
    b2 = 0.969 * b2 + w * 0.153852
    b3 = 0.8665 * b3 + w * 0.3104856
    b4 = 0.55 * b4 + w * 0.5329522
    b5 = -0.7616 * b5 - w * 0.016898
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
    b6 = w * 0.115926
    // Take out the lowest rumble so it sounds like water, not wind.
    high = 0.985 * (high + pink - previous)
    previous = pink
    out[i] = high * 0.55
  }
  // About 40 drops a second, each a short ring at its own pitch.
  const drops = Math.round((out.length / sampleRate) * 40)
  for (let d = 0; d < drops; d += 1) {
    const start = Math.floor(random() * out.length)
    const pitch = 1800 + random() * 3200
    const loud = 0.04 + random() * 0.08
    const length = Math.floor(sampleRate * (0.008 + random() * 0.02))
    for (let i = 0; i < length; i += 1) {
      const at = (start + i) % out.length
      const fade = Math.exp((-6 * i) / length)
      out[at] = (out[at] ?? 0) + Math.sin((2 * Math.PI * pitch * i) / sampleRate) * fade * loud
    }
  }
}

/**
 * Makes a buffer loop with no seam: its last half second is blended into its start and then cut
 * off, so the end runs straight on into the beginning. Noise is blended at equal power.
 */
export function loopable(
  samples: Float32Array<ArrayBuffer>,
  sampleRate: number
): Float32Array<ArrayBuffer> {
  const blend = Math.min(Math.floor(sampleRate / 2), Math.floor(samples.length / 4))
  const out = samples.slice(0, samples.length - blend)
  for (let i = 0; i < blend; i += 1) {
    const mix = i / blend
    const tail = samples[samples.length - blend + i] ?? 0
    out[i] = (samples[i] ?? 0) * Math.sqrt(mix) + tail * Math.sqrt(1 - mix)
  }
  return out
}

/** The samples for a sound, `seconds` long. */
export function focusNoise(
  sound: Exclude<FocusSound, 'off'>,
  sampleRate: number,
  seconds: number,
  random: Random = Math.random
): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.round(sampleRate * seconds))
  if (sound === 'white') {
    fillWhite(out, random)
  } else if (sound === 'brown') {
    fillBrown(out, random)
  } else {
    fillRain(out, random, sampleRate)
  }
  return loopable(out, sampleRate)
}
