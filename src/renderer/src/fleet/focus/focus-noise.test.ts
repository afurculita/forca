import { describe, expect, it } from 'vitest'
import { focusNoise, loopable, seededRandom } from './focus-noise'

const RATE = 8000

function rms(samples: Float32Array): number {
  let sum = 0
  for (const value of samples) {
    sum += value * value
  }
  return Math.sqrt(sum / samples.length)
}

/** How much each sample moves from the one before: high for hiss, low for rumble. */
function roughness(samples: Float32Array): number {
  let sum = 0
  for (let i = 1; i < samples.length; i += 1) {
    sum += Math.abs((samples[i] ?? 0) - (samples[i - 1] ?? 0))
  }
  return sum / samples.length / rms(samples)
}

describe('focus noise', () => {
  it('makes each sound at a gentle level, with nothing broken', () => {
    for (const sound of ['white', 'brown', 'rain'] as const) {
      const samples = focusNoise(sound, RATE, 2, seededRandom(7))
      expect(samples.every((value) => Number.isFinite(value) && Math.abs(value) <= 1)).toBe(true)
      expect(rms(samples)).toBeGreaterThan(0.02)
      expect(rms(samples)).toBeLessThan(0.4)
    }
  })

  it('sounds different: brown is a rumble, white a hiss', () => {
    const brown = roughness(focusNoise('brown', RATE, 2, seededRandom(1)))
    const white = roughness(focusNoise('white', RATE, 2, seededRandom(1)))
    expect(brown).toBeLessThan(white / 4)
  })

  it('loops with no jump at the seam', () => {
    const samples = new Float32Array(RATE).map((_, i) => Math.sin(i / 50))
    const out = loopable(samples, RATE)
    expect(out.length).toBe(RATE - RATE / 4)
    // The end runs on into what the start now holds: the original tail's first sample.
    const last = out.at(-1) ?? 0
    const first = out[0] ?? 0
    expect(Math.abs(first - last)).toBeLessThan(0.05)
  })
})
