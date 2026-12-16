import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WebContents } from 'electron'
import { watchQuiet, watchRequests } from './agent-browser-request-watch'

function fakeGuest() {
  const dbg = new EventEmitter()
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the watch reads only these members.
  const guest = { isDestroyed: () => false, debugger: dbg } as unknown as WebContents
  const send = (method: string, params: Record<string, unknown>, sessionId = ''): void => {
    dbg.emit('message', {}, method, params, sessionId)
  }
  return { guest, dbg, send }
}

describe('watchRequests', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(0)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('counts fetch and XHR requests once, through redirects, and ignores page resources', () => {
    const { guest, send } = fakeGuest()
    const watch = watchRequests(guest)
    send('Network.requestWillBeSent', { requestId: '1', type: 'Fetch' })
    send('Network.requestWillBeSent', { requestId: '1', type: 'Fetch' })
    send('Network.requestWillBeSent', { requestId: '2', type: 'XHR' })
    send('Network.requestWillBeSent', { requestId: '3', type: 'Image' })
    send('Network.requestWillBeSent', { requestId: '4', type: 'EventSource' })
    expect(watch.started()).toBe(2)
    expect(watch.pending()).toBe(2)
    send('Network.loadingFinished', { requestId: '1' })
    send('Network.loadingFailed', { requestId: '2' })
    expect(watch.pending()).toBe(0)
    watch.stop()
  })

  it('keeps the same request id apart across frame sessions', () => {
    const { guest, send } = fakeGuest()
    const watch = watchRequests(guest)
    send('Network.requestWillBeSent', { requestId: '1', type: 'Fetch' }, '')
    send('Network.requestWillBeSent', { requestId: '1', type: 'Fetch' }, 'frame')
    send('Network.loadingFinished', { requestId: '1' }, '')
    expect(watch.pending()).toBe(1)
    watch.stop()
  })

  it('resolves idle when the last request finishes, and false at the deadline', async () => {
    const { guest, send } = fakeGuest()
    const watch = watchRequests(guest)
    expect(await watch.idle(1_000)).toBe(true)
    send('Network.requestWillBeSent', { requestId: '1', type: 'Fetch' })
    const idle = watch.idle(1_000)
    send('Network.loadingFinished', { requestId: '1' })
    expect(await idle).toBe(true)
    send('Network.requestWillBeSent', { requestId: '2', type: 'Fetch' })
    const stuck = watch.idle(20)
    await vi.advanceTimersByTimeAsync(20)
    expect(await stuck).toBe(false)
    watch.stop()
  })

  it('stops listening when stopped', () => {
    const { guest, dbg, send } = fakeGuest()
    const watch = watchRequests(guest)
    watch.stop()
    expect(dbg.listenerCount('message')).toBe(0)
    send('Network.requestWillBeSent', { requestId: '1', type: 'Fetch' })
    expect(watch.started()).toBe(0)
  })

  it('gives a request that starts while the DOM rests another round', async () => {
    const { guest, send } = fakeGuest()
    const quiet = watchQuiet(guest, true)
    const rests: number[] = []
    const settled = await quiet.wait(async (quietMs) => {
      rests.push(quietMs)
      if (rests.length === 1) {
        // A debounced search fires during the first rest and answers later.
        send('Network.requestWillBeSent', { requestId: 's', type: 'Fetch' })
        void Promise.resolve().then(() => send('Network.loadingFinished', { requestId: 's' }))
      }
      return true
    })
    expect(settled).toBe(true)
    expect(rests).toEqual([450, 450])
    quiet.stop()
  })
})
