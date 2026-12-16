import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WebContents } from 'electron'
import { watchQuiet, watchRequests } from './agent-browser-request-watch'

vi.mock('../../routing/input-ownership/remote-cli-page-admission', () => ({
  readRemoteCliAdmittedPage: (_id: number, read: () => Promise<unknown>) => read()
}))

// The probe's scripts are told apart by what they do to its page state.
function fakeGuest(searchField = false, page: { marked?: boolean; read?: 0 | 1 | 2 } = {}) {
  const dbg = new EventEmitter()
  const ran: string[] = []
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the watch reads only these members.
  const guest = {
    id: 7,
    isDestroyed: () => false,
    debugger: dbg,
    executeJavaScriptInIsolatedWorld: async (_world: number, [{ code }]: { code: string }[]) => {
      if (code.includes('state.mark = {')) {
        ran.push('mark')
        return page.marked === true
      }
      if (code.includes('__forcaChange = undefined')) {
        ran.push('read')
        return page.read ?? 0
      }
      if (code.includes('__forcaChange = state')) {
        ran.push('arm')
        return true
      }
      return searchField
    }
  } as unknown as WebContents
  const send = (method: string, params: Record<string, unknown>, sessionId = ''): void => {
    dbg.emit('message', {}, method, params, sessionId)
  }
  return { guest, dbg, send, ran }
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
    const { guest, send } = fakeGuest(true)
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
    expect(rests).toEqual([450, 50])
    quiet.stop()
  })

  it('rests only briefly after text typed into a field that is not a search', async () => {
    const { guest } = fakeGuest(false)
    const quiet = watchQuiet(guest, true)
    const rests: number[] = []
    await quiet.wait(async (quietMs) => {
      rests.push(quietMs)
      return true
    })
    expect(rests).toEqual([50])
    quiet.stop()
  })

  it('keeps the page drawing from creation until stop', () => {
    const { guest } = fakeGuest()
    const release = vi.fn()
    const quiet = watchQuiet(guest, false, { holdPaint: () => release })
    expect(release).not.toHaveBeenCalled()
    quiet.stop()
    expect(release).toHaveBeenCalledTimes(1)
  })

  it('ends a long rest as soon as a debounced request starts', async () => {
    const { guest, send } = fakeGuest(true)
    const quiet = watchQuiet(guest, true)
    const rests: number[] = []
    const settled = quiet.wait((quietMs) => {
      rests.push(quietMs)
      if (rests.length === 1) {
        // The first rest never ends on its own; the request starting must end it.
        void Promise.resolve().then(() => {
          send('Network.requestWillBeSent', { requestId: 'd', type: 'Fetch' })
          send('Network.loadingFinished', { requestId: 'd' })
        })
        return new Promise<boolean>(() => {})
      }
      return Promise.resolve(true)
    })
    expect(await settled).toBe(true)
    expect(rests).toEqual([450, 50])
    quiet.stop()
  })
})

describe('watchQuiet read-ahead', () => {
  const prefetcher = () => {
    const prefetch = { use: vi.fn(), drop: vi.fn() }
    return { prefetch, prefetchRead: vi.fn(() => prefetch) }
  }
  const rest = async (): Promise<boolean> => true

  it('starts the page read when the DOM rest begins, and uses it if the page did not change again', async () => {
    const { guest, ran } = fakeGuest(false, { marked: true, read: 2 })
    const { prefetch, prefetchRead } = prefetcher()
    const quiet = watchQuiet(guest, false, { prefetchRead })
    await quiet.arm()
    await quiet.wait(async () => {
      // The page is marked before its rest starts.
      expect(ran).toEqual(['arm', 'mark'])
      return true
    })
    expect(await quiet.unchanged()).toBe(false)
    expect(prefetchRead).toHaveBeenCalledTimes(1)
    expect(prefetch.use).toHaveBeenCalledTimes(1)
    expect(prefetch.drop).not.toHaveBeenCalled()
    quiet.stop()
  })

  it('drops the read when the page changed after the mark', async () => {
    const { guest } = fakeGuest(false, { marked: true, read: 0 })
    const { prefetch, prefetchRead } = prefetcher()
    const quiet = watchQuiet(guest, false, { prefetchRead })
    await quiet.arm()
    await quiet.wait(rest)
    expect(await quiet.unchanged()).toBe(false)
    expect(prefetch.use).not.toHaveBeenCalled()
    expect(prefetch.drop).toHaveBeenCalledTimes(1)
    expect(prefetchRead).toHaveBeenCalledTimes(1)
    quiet.stop()
  })

  it('reads nothing ahead on a page the action has not changed, or cannot be watched', async () => {
    const { guest } = fakeGuest(false, { marked: false, read: 1 })
    const { prefetchRead } = prefetcher()
    const quiet = watchQuiet(guest, false, { prefetchRead })
    await quiet.arm()
    await quiet.wait(rest)
    expect(await quiet.unchanged()).toBe(true)
    expect(prefetchRead).not.toHaveBeenCalled()
    quiet.stop()
  })

  it('waits out a search debounce before reading ahead, and replaces the read each round', async () => {
    const { guest, send } = fakeGuest(true, { marked: true, read: 2 })
    const first = { use: vi.fn(), drop: vi.fn() }
    const second = { use: vi.fn(), drop: vi.fn() }
    const prefetchRead = vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second)
    const quiet = watchQuiet(guest, true, { prefetchRead })
    await quiet.arm()
    const rests: number[] = []
    await quiet.wait(async (quietMs) => {
      rests.push(quietMs)
      if (rests.length === 1) {
        // Nothing is read ahead of the 450 ms debounce rest.
        expect(prefetchRead).not.toHaveBeenCalled()
      }
      // Long enough for the page to answer the mark, as a real rest is.
      await new Promise((resolve) => setTimeout(resolve, 2))
      if (rests.length < 3) {
        // Each of the first two rests is cut short by a request that then answers.
        const requestId = `r${rests.length}`
        send('Network.requestWillBeSent', { requestId, type: 'Fetch' })
        void Promise.resolve().then(() => send('Network.loadingFinished', { requestId }))
      }
      return true
    })
    expect(rests).toEqual([450, 50, 50])
    await quiet.unchanged()
    expect(first.drop).toHaveBeenCalledTimes(1)
    expect(first.use).not.toHaveBeenCalled()
    expect(second.use).toHaveBeenCalledTimes(1)
    quiet.stop()
  })

  it('drops a read nobody took when the watch stops', async () => {
    const { guest } = fakeGuest(false, { marked: true })
    const { prefetch, prefetchRead } = prefetcher()
    const quiet = watchQuiet(guest, false, { prefetchRead })
    await quiet.arm()
    await quiet.wait(rest)
    quiet.stop()
    await vi.waitFor(() => expect(prefetch.drop).toHaveBeenCalledTimes(1))
  })
})
