import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import {
  STORAGE_READ_SCRIPT,
  cookieAppliesToHost,
  localStateOrigin,
  normalizeStateName,
  parseAppStateData,
  parseAppStateIndex,
  parseStorageDump,
  storageWriteScript
} from './app-states'

class FakeStorage {
  items = new Map<string, string>()
  get length(): number {
    return this.items.size
  }
  key(index: number): string | null {
    return [...this.items.keys()][index] ?? null
  }
  getItem(key: string): string | null {
    return this.items.get(key) ?? null
  }
  setItem(key: string, value: string): void {
    this.items.set(key, value)
  }
  clear(): void {
    this.items.clear()
  }
}

describe('normalizeStateName', () => {
  it('trims a typed name and refuses empty, long or control-character names', () => {
    expect(normalizeStateName('  admin logged in ')).toBe('admin logged in')
    expect(normalizeStateName('   ')).toBeNull()
    expect(normalizeStateName('x'.repeat(61))).toBeNull()
    expect(normalizeStateName('a\nb')).toBeNull()
    expect(normalizeStateName(3)).toBeNull()
  })
})

describe('localStateOrigin', () => {
  it('gives the origin of a local page only', () => {
    expect(localStateOrigin('http://localhost:3000/cart?x=1')).toBe('http://localhost:3000')
    expect(localStateOrigin('https://app.localhost/')).toBe('https://app.localhost')
    expect(localStateOrigin('http://127.0.0.1:5173/')).toBe('http://127.0.0.1:5173')
    expect(localStateOrigin('https://example.com/')).toBeNull()
    expect(localStateOrigin('not a url')).toBeNull()
  })
})

describe('cookieAppliesToHost', () => {
  it('keeps host-only cookies to their host and domain cookies to the hosts below them', () => {
    expect(cookieAppliesToHost({ domain: 'localhost', hostOnly: true }, 'localhost')).toBe(true)
    expect(cookieAppliesToHost({ domain: 'localhost', hostOnly: true }, 'app.localhost')).toBe(
      false
    )
    expect(cookieAppliesToHost({ domain: '.app.localhost' }, 'api.app.localhost')).toBe(true)
    expect(cookieAppliesToHost({ domain: '.app.localhost' }, 'app.localhost')).toBe(true)
    expect(cookieAppliesToHost({ domain: '.other.localhost' }, 'app.localhost')).toBe(false)
    expect(cookieAppliesToHost({ domain: 'example.com', hostOnly: true }, 'localhost')).toBe(false)
    expect(cookieAppliesToHost({}, 'localhost')).toBe(false)
  })
})

describe('parseAppStateIndex', () => {
  const good = {
    id: 'a1',
    name: 'admin',
    origin: 'http://localhost:3000',
    savedAt: 1,
    cookies: 2,
    localItems: 3,
    sessionItems: 0
  }

  it('keeps well-formed entries and drops broken, duplicate or non-local ones', () => {
    const states = parseAppStateIndex({
      states: [
        good,
        { ...good },
        { ...good, id: 'b2', origin: 'https://example.com' },
        { ...good, id: '../x' },
        { ...good, id: 'c3', cookies: 'many' },
        null
      ]
    })
    expect(states).toEqual([good])
    expect(parseAppStateIndex(null)).toEqual([])
    expect(parseAppStateIndex({ states: 'no' })).toEqual([])
  })
})

describe('parseAppStateData', () => {
  it('keeps only usable cookies and string storage pairs', () => {
    const data = parseAppStateData({
      cookies: [
        { name: 'sid', value: 'v', domain: 'localhost', hostOnly: true, sameSite: 'lax', x: 1 },
        { name: 5 }
      ],
      local: [['k', 'v'], ['bad']],
      session: []
    })
    expect(data).toEqual({
      cookies: [
        {
          name: 'sid',
          value: 'v',
          domain: 'localhost',
          hostOnly: true,
          path: undefined,
          secure: undefined,
          httpOnly: undefined,
          session: undefined,
          expirationDate: undefined,
          sameSite: 'lax'
        }
      ],
      local: [['k', 'v']],
      session: []
    })
    expect(parseAppStateData({ cookies: [], local: [] })).toBeNull()
  })
})

describe('storage scripts', () => {
  it('read the storage as pairs and write saved pairs back over it', () => {
    const localStorage = new FakeStorage()
    const sessionStorage = new FakeStorage()
    localStorage.setItem('cart', '[]')
    sessionStorage.setItem('tab', '1')
    const window = { localStorage, sessionStorage }
    expect(parseStorageDump(runInNewContext(STORAGE_READ_SCRIPT, { window }))).toEqual({
      local: [['cart', '[]']],
      session: [['tab', '1']]
    })
    const written = runInNewContext(
      storageWriteScript({ local: [['user', '"admin"']], session: [['x', '</script>']] }),
      { window }
    )
    expect(written).toBe(true)
    expect([...localStorage.items]).toEqual([['user', '"admin"']])
    expect([...sessionStorage.items]).toEqual([['x', '</script>']])
  })

  it('reports a page whose storage cannot be read', () => {
    const window = {
      get localStorage(): never {
        throw new Error('denied')
      },
      sessionStorage: new FakeStorage()
    }
    expect(runInNewContext(STORAGE_READ_SCRIPT, { window })).toBeNull()
  })
})
