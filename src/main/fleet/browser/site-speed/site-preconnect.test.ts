import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Handler = (event: unknown, ...args: unknown[]) => void

const fake = vi.hoisted(() => {
  const handlers = new Map<string, Handler>()
  const appEvents: { created?: (event: unknown, contents: unknown) => void } = {}
  const guests = new Map<number, unknown>()
  const defaultSession = { preconnect: vi.fn() }
  const registry = { deferred: false, needsInit: false }
  return { handlers, appEvents, guests, defaultSession, registry }
})

vi.mock('electron', () => ({
  app: {
    on: (name: string, listener: (event: unknown, contents: unknown) => void) => {
      if (name === 'web-contents-created') {
        fake.appEvents.created = listener
      }
    }
  },
  ipcMain: {
    removeAllListeners: (channel: string) => fake.handlers.delete(channel),
    on: (channel: string, handler: Handler) => fake.handlers.set(channel, handler)
  },
  session: { fromPartition: () => fake.defaultSession },
  webContents: { fromId: (id: number) => fake.guests.get(id) ?? null }
}))

vi.mock('../../../browser/sessions/profiles/browser-session-registry', () => ({
  browserSessionRegistry: {
    resolvePartition: () => 'persist:orca-browser',
    isPartitionDeferred: () => fake.registry.deferred,
    needsSessionInitialization: () => fake.registry.needsInit
  }
}))

const { installSitePreconnect } = await import('./site-preconnect')
const { FLEET_SITE_SPEED_CHANNELS } = await import('../../../../shared/fleet/site-speed/site-speed')

function makeGuest(pageUrl: string) {
  const guest = Object.assign(new EventEmitter(), {
    session: { preconnect: vi.fn() },
    executeJavaScriptInIsolatedWorld: vi.fn(() => Promise.resolve(true)),
    getType: () => 'webview',
    getURL: () => pageUrl,
    isDestroyed: () => false
  })
  return guest
}

function origins(preconnect: ReturnType<typeof vi.fn>): string[] {
  return preconnect.mock.calls.map(([options]) => (options as { url: string }).url)
}

describe('site preconnect', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    fake.handlers.clear()
    fake.guests.clear()
    fake.defaultSession.preconnect.mockClear()
    fake.registry.deferred = false
    fake.registry.needsInit = false
    installSitePreconnect()
  })
  afterEach(() => vi.useRealTimers())

  it("opens a hovered link's site in the page's own session after a short hold", () => {
    const guest = makeGuest('https://news.ycombinator.com/')
    fake.appEvents.created?.({}, guest)
    guest.emit('update-target-url', {}, 'https://github.com/electron/electron')
    vi.advanceTimersByTime(50)
    expect(guest.session.preconnect).not.toHaveBeenCalled()
    vi.advanceTimersByTime(50)
    expect(origins(guest.session.preconnect)).toEqual([
      'https://github.com',
      'https://github.githubassets.com',
      'https://avatars.githubusercontent.com'
    ])
  })

  it('skips a link that only passes under the pointer, and links to the same site', () => {
    const guest = makeGuest('https://github.com/a')
    fake.appEvents.created?.({}, guest)
    guest.emit('update-target-url', {}, 'https://example.com/')
    vi.advanceTimersByTime(30)
    guest.emit('update-target-url', {}, '')
    guest.emit('update-target-url', {}, 'https://github.com/b')
    vi.advanceTimersByTime(500)
    expect(guest.session.preconnect).not.toHaveBeenCalled()
  })

  it("uses the typing page's guest session for the address bar", () => {
    const guest = makeGuest('https://example.com/')
    fake.guests.set(7, guest)
    fake.handlers.get(FLEET_SITE_SPEED_CHANNELS.preconnect)?.({}, 7, 'https://www.reddit.com/')
    expect(origins(guest.session.preconnect)[0]).toBe('https://www.reddit.com')
    expect(fake.defaultSession.preconnect).not.toHaveBeenCalled()
  })

  it('uses the default profile when the page has no guest yet', () => {
    fake.handlers.get(FLEET_SITE_SPEED_CHANNELS.preconnect)?.({}, null, 'https://x.com/home')
    expect(origins(fake.defaultSession.preconnect)[0]).toBe('https://x.com')
  })

  it('warms at most five sites, and none before the default profile is set up', () => {
    fake.registry.needsInit = true
    const warm = fake.handlers.get(FLEET_SITE_SPEED_CHANNELS.warmSites)
    warm?.({}, ['https://a.example/'])
    expect(fake.defaultSession.preconnect).not.toHaveBeenCalled()
    fake.registry.needsInit = false
    warm?.(
      {},
      ['a', 'b', 'c', 'd', 'e', 'f'].map((n) => `https://${n}.example/`)
    )
    expect(origins(fake.defaultSession.preconnect)).toHaveLength(5)
  })

  it('adds press-prefetch rules to each new web page, in its own script world', () => {
    const guest = makeGuest('https://en.wikipedia.org/wiki/Web_browser')
    fake.appEvents.created?.({}, guest)
    guest.emit('dom-ready')
    expect(guest.executeJavaScriptInIsolatedWorld).toHaveBeenCalledTimes(1)
    const [world, [script]] = guest.executeJavaScriptInIsolatedWorld.mock.calls[0] as unknown as [
      number,
      { code: string }[]
    ]
    expect(world).toBe(4741)
    expect(script.code).toContain('speculationrules')
  })

  it('adds no rules to a page that is not on the web', () => {
    const guest = makeGuest('about:blank')
    fake.appEvents.created?.({}, guest)
    guest.emit('dom-ready')
    expect(guest.executeJavaScriptInIsolatedWorld).not.toHaveBeenCalled()
  })

  it('ignores bad messages', () => {
    fake.handlers.get(FLEET_SITE_SPEED_CHANNELS.preconnect)?.({}, 'x', 42)
    fake.handlers.get(FLEET_SITE_SPEED_CHANNELS.warmSites)?.({}, 'nope')
    fake.handlers.get(FLEET_SITE_SPEED_CHANNELS.preconnect)?.({}, 99, 'https://x.com/')
    expect(fake.defaultSession.preconnect).not.toHaveBeenCalled()
  })
})
