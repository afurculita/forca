import { EventEmitter } from 'node:events'
import type { BrowserWindow } from 'electron'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { trackPopupOverlayTab } from './popup-overlay-tracking'

function fakeWindow(): {
  window: BrowserWindow
  emitter: EventEmitter
  host: EventEmitter
  state: { visible: boolean }
} {
  const emitter = new EventEmitter()
  const host = Object.assign(new EventEmitter(), { isDestroyed: () => false })
  const state = { visible: true }
  const fake = Object.assign(emitter, {
    webContents: host,
    isDestroyed: () => false,
    isVisible: () => state.visible,
    isMinimized: () => false
  })
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the tracker uses only the members faked here.
  return { window: fake as unknown as BrowserWindow, emitter, host, state }
}

// Lets the measure promise chain settle under fake timers.
const settle = () => vi.advanceTimersByTimeAsync(0)

describe('trackPopupOverlayTab', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('measures at once, then less often while nothing moves', async () => {
    const { window } = fakeWindow()
    const measure = vi.fn(async () => false)
    const stop = trackPopupOverlayTab(window, measure)
    await settle()
    expect(measure).toHaveBeenCalledTimes(1)
    // Waits 400, 800, 1600, then 2000 ms each time.
    for (const wait of [400, 800, 1600, 2000, 2000]) {
      await vi.advanceTimersByTimeAsync(wait - 1)
      const before = measure.mock.calls.length
      await vi.advanceTimersByTimeAsync(1)
      expect(measure.mock.calls.length).toBe(before + 1)
    }
    stop()
  })

  it('stops while the window is hidden and measures again when it shows', async () => {
    const { window, emitter, state } = fakeWindow()
    const measure = vi.fn(async () => false)
    const stop = trackPopupOverlayTab(window, measure)
    await settle()
    state.visible = false
    emitter.emit('hide')
    await vi.advanceTimersByTimeAsync(10_000)
    expect(measure).toHaveBeenCalledTimes(1)
    state.visible = true
    emitter.emit('show')
    await settle()
    expect(measure).toHaveBeenCalledTimes(2)
    stop()
  })

  it('measures at once on a wake signal, even while the window is hidden', async () => {
    const { window, state } = fakeWindow()
    state.visible = false
    const measure = vi.fn(async () => false)
    let wake = () => {}
    const unsubscribe = vi.fn()
    const stop = trackPopupOverlayTab(window, measure, (listener) => {
      wake = listener
      return unsubscribe
    })
    await settle()
    expect(measure).toHaveBeenCalledTimes(1)
    wake()
    await settle()
    expect(measure).toHaveBeenCalledTimes(2)
    stop()
    expect(unsubscribe).toHaveBeenCalled()
  })

  it('measures at once after a click, not after a mouse move', async () => {
    const { window, host } = fakeWindow()
    const measure = vi.fn(async () => false)
    const stop = trackPopupOverlayTab(window, measure)
    await settle()
    host.emit('input-event', {}, { type: 'mouseMove' })
    await settle()
    expect(measure).toHaveBeenCalledTimes(1)
    host.emit('input-event', {}, { type: 'mouseUp' })
    await settle()
    expect(measure).toHaveBeenCalledTimes(2)
    stop()
    await vi.advanceTimersByTimeAsync(10_000)
    expect(measure).toHaveBeenCalledTimes(2)
  })
})
