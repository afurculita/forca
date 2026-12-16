import { describe, expect, it } from 'vitest'
import { isIdleEnough, LIVE_IDLE_MS, liveUpdateFor } from './live-build-model'

const stamp = (main: string, preload: string, renderer: string) => ({
  main,
  preload,
  renderer,
  builtAt: 0
})

describe('liveUpdateFor', () => {
  it('asks nothing outside a live build or before the window knows its build', () => {
    expect(liveUpdateFor({ latest: null, mainLoaded: null }, null)).toBeNull()
    expect(liveUpdateFor({ latest: stamp('m', 'p', 'r'), mainLoaded: 'm' }, null)).toBeNull()
  })

  it('asks nothing when the window runs the newest build', () => {
    const state = { latest: stamp('m', 'p', 'r'), mainLoaded: 'm' }
    expect(liveUpdateFor(state, { preload: 'p', renderer: 'r' })).toBeNull()
  })

  it('asks for a reload when screen or preload code changed', () => {
    const loaded = { preload: 'p', renderer: 'r' }
    expect(liveUpdateFor({ latest: stamp('m', 'p', 'r2'), mainLoaded: 'm' }, loaded)).toBe('reload')
    expect(liveUpdateFor({ latest: stamp('m', 'p2', 'r'), mainLoaded: 'm' }, loaded)).toBe('reload')
  })

  it('asks for a restart when main code changed, even if the screen changed too', () => {
    const loaded = { preload: 'p', renderer: 'r' }
    expect(liveUpdateFor({ latest: stamp('m2', 'p', 'r2'), mainLoaded: 'm' }, loaded)).toBe(
      'restart'
    )
  })
})

describe('isIdleEnough', () => {
  it('waits for a quiet spell with nothing open', () => {
    expect(isIdleEnough(LIVE_IDLE_MS, 0, false)).toBe(true)
    expect(isIdleEnough(LIVE_IDLE_MS - 1, 0, false)).toBe(false)
    expect(isIdleEnough(LIVE_IDLE_MS * 2, 0, true)).toBe(false)
  })
})
