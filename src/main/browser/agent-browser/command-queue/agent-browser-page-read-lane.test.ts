import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isPageReadLaneClear, runPageRead } from './agent-browser-page-read-lane'

describe('isPageReadLaneClear', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('is false while a read runs and while another page rests after it', async () => {
    expect(isPageReadLaneClear('a')).toBe(true)
    let finish: () => void = () => {}
    const reading = runPageRead(
      'a',
      () =>
        new Promise<void>((resolve) => {
          finish = resolve
        })
    )
    await vi.advanceTimersByTimeAsync(40)
    expect(isPageReadLaneClear('a')).toBe(false)
    expect(isPageReadLaneClear('b')).toBe(false)
    finish()
    await reading
    // The page's own next read starts at once; another page first rests as long as the read took.
    expect(isPageReadLaneClear('a')).toBe(true)
    expect(isPageReadLaneClear('b')).toBe(false)
    await vi.advanceTimersByTimeAsync(41)
    expect(isPageReadLaneClear('b')).toBe(true)
  })
})
