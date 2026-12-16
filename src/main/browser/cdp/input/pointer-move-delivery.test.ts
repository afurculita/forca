import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deliverPointerMoveNow } from './pointer-move-delivery'

const MOVE = { type: 'mouseMoved', x: 20, y: 30 }

function fakeGuest(destroyed = false) {
  return { isDestroyed: () => destroyed, sendInputEvent: vi.fn() }
}

describe('deliverPointerMoveNow', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('nudges the page at once, with a mouse enter at the point of the move', () => {
    const guest = fakeGuest()
    deliverPointerMoveNow(guest, 'Input.dispatchMouseEvent', MOVE, undefined, new Promise(() => {}))
    expect(guest.sendInputEvent).toHaveBeenCalledTimes(1)
    expect(guest.sendInputEvent).toHaveBeenCalledWith({ type: 'mouseEnter', x: 20, y: 30 })
  })

  it('nudges again until the page has answered the move, then stops', async () => {
    const guest = fakeGuest()
    let answer: () => void = () => {}
    const sent = new Promise<void>((resolve) => {
      answer = resolve
    })
    deliverPointerMoveNow(guest, 'Input.dispatchMouseEvent', MOVE, undefined, sent)
    await vi.advanceTimersByTimeAsync(12)
    // At 0, 4 and 12 ms: the move may reach the renderer after the first nudge.
    expect(guest.sendInputEvent).toHaveBeenCalledTimes(3)
    answer()
    await vi.advanceTimersByTimeAsync(1_000)
    expect(guest.sendInputEvent).toHaveBeenCalledTimes(3)
  })

  it('stops after a move the page never answers', async () => {
    const guest = fakeGuest()
    deliverPointerMoveNow(guest, 'Input.dispatchMouseEvent', MOVE, undefined, new Promise(() => {}))
    await vi.advanceTimersByTimeAsync(10_000)
    expect(guest.sendInputEvent).toHaveBeenCalledTimes(5)
  })

  it('stops when the move fails', async () => {
    const guest = fakeGuest()
    const failed = Promise.reject(new Error('Target closed'))
    deliverPointerMoveNow(guest, 'Input.dispatchMouseEvent', MOVE, undefined, failed)
    await vi.advanceTimersByTimeAsync(1_000)
    expect(guest.sendInputEvent).toHaveBeenCalledTimes(1)
  })

  it('leaves presses, wheels, keys and frame sessions alone', async () => {
    const guest = fakeGuest()
    const pending = new Promise(() => {})
    const press = { type: 'mousePressed', x: 20, y: 30 }
    const wheel = { type: 'mouseWheel', x: 20, y: 30, deltaY: 120 }
    deliverPointerMoveNow(guest, 'Input.dispatchMouseEvent', press, undefined, pending)
    deliverPointerMoveNow(guest, 'Input.dispatchMouseEvent', wheel, undefined, pending)
    deliverPointerMoveNow(guest, 'Input.dispatchKeyEvent', { type: 'keyDown' }, undefined, pending)
    deliverPointerMoveNow(guest, 'Input.dispatchMouseEvent', undefined, undefined, pending)
    // The nudge goes to the page's own widget, not to a cross-site frame's.
    deliverPointerMoveNow(guest, 'Input.dispatchMouseEvent', MOVE, 'frame-session', pending)
    await vi.advanceTimersByTimeAsync(1_000)
    expect(guest.sendInputEvent).not.toHaveBeenCalled()
  })

  it('rounds the point and skips a move that has none', () => {
    const guest = fakeGuest()
    const pending = new Promise(() => {})
    const between = { type: 'mouseMoved', x: 20.4, y: 30.6 }
    deliverPointerMoveNow(guest, 'Input.dispatchMouseEvent', between, undefined, pending)
    expect(guest.sendInputEvent).toHaveBeenCalledWith({ type: 'mouseEnter', x: 20, y: 31 })
    guest.sendInputEvent.mockClear()
    deliverPointerMoveNow(
      guest,
      'Input.dispatchMouseEvent',
      { type: 'mouseMoved' },
      undefined,
      pending
    )
    expect(guest.sendInputEvent).not.toHaveBeenCalled()
  })

  it('survives a page that is gone or refuses the call', async () => {
    const gone = fakeGuest(true)
    deliverPointerMoveNow(gone, 'Input.dispatchMouseEvent', MOVE, undefined, Promise.resolve())
    expect(gone.sendInputEvent).not.toHaveBeenCalled()
    const refusing = fakeGuest()
    refusing.sendInputEvent.mockImplementation(() => {
      throw new Error('Object has been destroyed')
    })
    expect(() =>
      deliverPointerMoveNow(
        refusing,
        'Input.dispatchMouseEvent',
        MOVE,
        undefined,
        Promise.resolve()
      )
    ).not.toThrow()
    await vi.advanceTimersByTimeAsync(1_000)
  })
})
