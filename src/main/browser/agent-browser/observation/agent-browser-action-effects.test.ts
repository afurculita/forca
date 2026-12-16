import { EventEmitter } from 'node:events'
import { describe, expect, it, vi } from 'vitest'
import type { WebContents } from 'electron'
import { runWithActionEffects, type ActionEffectsHost } from './agent-browser-action-effects'
import type { BrowserPageEvent } from '../../guest-lifecycle/page-activity/browser-page-events'
import { readBrowserActionEffects } from '../../../../shared/browser/automation/browser-action-effects'

vi.mock('../../routing/input-ownership/remote-cli-page-admission', () => ({
  readRemoteCliAdmittedPage: (_id: number, read: () => Promise<unknown>) => read()
}))

// Real agent-browser 0.39.4 `snapshot --delta` replies.
const UNCHANGED = { snapshot: { kind: 'unchanged', baseRevision: 1, revision: 2 } }
const FULL = {
  snapshot: { kind: 'full', revision: 1, tree: '- StaticText "client secret GOCSPX-x"' }
}

// World 1209 is the change probe; `unchanged` decides what its read proves.
function fakeGuest(url = 'http://127.0.0.1/login.html', title = 'Login', unchanged = false) {
  const guest = Object.assign(new EventEmitter(), {
    id: 7,
    url,
    title,
    getURL: () => guest.url,
    getTitle: () => guest.title,
    isDestroyed: () => false,
    isLoadingMainFrame: () => false,
    executeJavaScriptInIsolatedWorld: vi.fn(async (world: number, [{ code }]: { code: string }[]) =>
      // The probe's read answers 1 for a page proved unchanged, 0 for one it cannot vouch for.
      world === 1_209 && code.includes('__forcaChange = undefined') ? (unchanged ? 1 : 0) : true
    ),
    debugger: new EventEmitter()
  })
  return guest
}

function fakeHost(
  guest: ReturnType<typeof fakeGuest>,
  snapshots: unknown[],
  hasDeltaBaseline = false
) {
  const pageEvents = new Set<(event: BrowserPageEvent) => void>()
  const tabs = new Map<string, string>([['page-1', guest.url]])
  const host: ActionEffectsHost = {
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the effects layer reads only the guest members faked here.
    guest: () => guest as unknown as WebContents,
    tabUrls: () => new Map(tabs),
    loadError: () => null,
    httpStatus: () => null,
    authNoticeProfile: () => ({ profileId: 'default', profileLabel: 'Default' }),
    withholdsPageText: async () => false,
    hasDeltaBaseline: () => hasDeltaBaseline,
    forgetDeltaBaseline: vi.fn(),
    snapshotDelta: vi.fn(async () => {
      const next = snapshots.shift()
      if (next instanceof Error) {
        throw next
      }
      return next
    }),
    observePageEvents: (listener) => {
      pageEvents.add(listener)
      return () => pageEvents.delete(listener)
    },
    admit: vi.fn()
  }
  return { host }
}

describe('runWithActionEffects', () => {
  it('redacts URL effects before clipping can truncate a long bearer', async () => {
    const guest = fakeGuest()
    const { host } = fakeHost(guest, [UNCHANGED, UNCHANGED])
    const result = await runWithActionEffects(host, async () => {
      guest.url = `https://kagi.com/search?token=${'synthetic'.repeat(500)}&q=one`
      guest.title = guest.url
      return { clicked: 'link' }
    })
    expect(readBrowserActionEffects(result)).toMatchObject({
      url: 'https://kagi.com/search?q=one',
      title: 'https://kagi.com/search?q=one'
    })
  })

  it('keeps a clipped page title from splitting a surrogate pair', async () => {
    const guest = fakeGuest()
    const { host } = fakeHost(guest, [UNCHANGED, UNCHANGED])
    // A page title at the 300-unit clip: the emoji's high surrogate would be the last unit kept.
    const result = await runWithActionEffects(host, async () => {
      guest.title = `${'a'.repeat(299)}\u{1F600}tail`
      return { clicked: 'link' }
    })
    expect(readBrowserActionEffects(result)).toMatchObject({ title: `${'a'.repeat(299)}…` })
  })

  it('returns no page text when the page became withheld while its read was under way', async () => {
    const guest = fakeGuest()
    const { host } = fakeHost(guest, [FULL], true)
    let withheld = false
    host.withholdsPageText = async () => withheld
    host.snapshotDelta = async () => {
      withheld = true
      return FULL
    }
    const result = await runWithActionEffects(host, async () => ({ clicked: 'create' }))
    expect(readBrowserActionEffects(result)?.page).toBeUndefined()
    expect(JSON.stringify(result)).not.toContain('client secret')
    expect(host.forgetDeltaBaseline).toHaveBeenCalled()
  })

  it('does not re-emit the outgoing page status or authNotice when a started navigation aborts without committing', async () => {
    const guest = fakeGuest('https://app.example.com/private', 'Not Found')
    const { host } = fakeHost(guest, [UNCHANGED], true)
    host.httpStatus = () => 404
    const result = await runWithActionEffects(host, async () => {
      guest.emit('did-start-navigation', { isMainFrame: true, isSameDocument: false })
      guest.emit('did-fail-load', {}, -3, 'ERR_ABORTED', 'https://app.example.com/download', true)
      guest.emit('did-stop-loading')
      return { clicked: 'download' }
    })
    const effects = readBrowserActionEffects(result)
    expect(effects?.httpStatus).toBeUndefined()
    expect(effects?.authNotice).toBeUndefined()
  })

  it('reads the page only after the requests the action started have answered', async () => {
    const guest = fakeGuest()
    const { host } = fakeHost(guest, [UNCHANGED], true)
    const order: string[] = []
    host.snapshotDelta = async () => {
      order.push('read')
      return UNCHANGED
    }
    const send = (method: string, requestId: string, type?: string): void => {
      guest.debugger.emit('message', {}, method, { requestId, type }, '')
    }
    await runWithActionEffects(host, async () => {
      send('Network.requestWillBeSent', 'search', 'Fetch')
      setTimeout(() => {
        order.push('answered')
        send('Network.loadingFinished', 'search')
      }, 150)
      return { pressed: 'Enter' }
    })
    expect(order).toEqual(['answered', 'read'])
  })

  it('waits longer for a quiet page after typed text', async () => {
    const guest = fakeGuest()
    const { host } = fakeHost(guest, [UNCHANGED, UNCHANGED], true)
    await runWithActionEffects(host, async () => ({ filled: '@e1' }), { textEntry: true })
    expect(guest.executeJavaScriptInIsolatedWorld).toHaveBeenCalledWith(expect.any(Number), [
      { code: expect.stringContaining('(450, ') }
    ])
  })

  it('skips the page read when the probe proves the page unchanged', async () => {
    const guest = fakeGuest(undefined, undefined, true)
    const { host } = fakeHost(guest, [FULL], true)
    const result = await runWithActionEffects(host, async () => ({ pressed: 'Escape' }))
    expect(host.snapshotDelta).not.toHaveBeenCalled()
    expect(readBrowserActionEffects(result)?.page).toBe('unchanged')
    expect(host.forgetDeltaBaseline).not.toHaveBeenCalled()
  })

  it('reads the page when the probe cannot prove it unchanged', async () => {
    const guest = fakeGuest()
    const { host } = fakeHost(guest, [UNCHANGED], true)
    await runWithActionEffects(host, async () => ({ clicked: '@e1' }))
    expect(host.snapshotDelta).toHaveBeenCalledTimes(1)
  })
})
