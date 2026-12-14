import { EventEmitter } from 'node:events'
import { describe, expect, it, vi } from 'vitest'
import { FLEET_SPACE_SWIPE_CHANNELS } from '../../../shared/fleet/spaces/space-swipe'
import { installFleetSpaceSwipe } from './space-swipe'

function fakeHost() {
  const emitter = new EventEmitter()
  const mainFrame = {}
  const send = vi.fn()
  const host = Object.assign(emitter, { mainFrame, send, isDestroyed: () => false })
  const report = (over: boolean, frame: unknown = mainFrame): void => {
    emitter.emit('ipc-message', { senderFrame: frame }, FLEET_SPACE_SWIPE_CHANNELS.over, {
      gestureId: 1,
      over
    })
  }
  return { host, send, report }
}

describe('installFleetSpaceSwipe', () => {
  it('sends a swipe over the sidebar to the space switcher, and others to back/forward', () => {
    const { host, send, report } = fakeHost()
    const swipe = installFleetSpaceSwipe(host)
    const history = vi.fn()

    report(true)
    expect(swipe.canNavigate(() => false)).toBe(true)
    swipe.route({ kind: 'progress', direction: 'back', progress: 0.5 }, history)
    swipe.route({ kind: 'commit', direction: 'back' }, history)
    expect(send.mock.calls.map(([channel, update]) => [channel, update.kind])).toEqual([
      [FLEET_SPACE_SWIPE_CHANNELS.swipe, 'progress'],
      [FLEET_SPACE_SWIPE_CHANNELS.swipe, 'commit']
    ])
    expect(history).not.toHaveBeenCalled()

    // The gesture ended; the next one over a page goes back as before.
    expect(swipe.canNavigate(() => false)).toBe(false)
    report(false)
    swipe.route({ kind: 'commit', direction: 'back' }, history)
    expect(history).toHaveBeenCalledTimes(1)
    expect(send).toHaveBeenCalledTimes(2)
  })

  it('ignores reports from frames other than the window itself', () => {
    const { host, send, report } = fakeHost()
    const swipe = installFleetSpaceSwipe(host)
    report(true, {})
    const history = vi.fn()
    swipe.route({ kind: 'commit', direction: 'forward' }, history)
    expect(history).toHaveBeenCalledTimes(1)
    expect(send).not.toHaveBeenCalled()
  })
})
