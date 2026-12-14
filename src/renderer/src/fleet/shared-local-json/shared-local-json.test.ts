import { describe, expect, it } from 'vitest'
import {
  createSharedLocalJson,
  mergeSharedJson,
  parseStoredJson,
  type SplitRule
} from './shared-local-json'

// One entry per room and per workspace's panes, like the rooms store.
const byRoom: SplitRule = (path) => path.length <= 1

describe('mergeSharedJson', () => {
  const base = { rooms: { a: { on: true }, b: { on: true } }, panes: { w: { left: 'L' } } }

  it('keeps both windows changes when two windows save from the same start', () => {
    const fromA = mergeSharedJson(
      base,
      { ...base, rooms: { ...base.rooms, a: { on: false } } },
      base,
      byRoom
    )
    const fromB = mergeSharedJson(
      base,
      { ...base, rooms: { ...base.rooms, c: { on: true } } },
      fromA,
      byRoom
    )
    expect(fromB).toEqual({
      rooms: { a: { on: false }, b: { on: true }, c: { on: true } },
      panes: { w: { left: 'L' } }
    })
  })

  it('keeps a deletion when the other window saves a stale copy', () => {
    const fromA = mergeSharedJson(base, { ...base, rooms: { a: { on: true } } }, base, byRoom)
    const fromB = mergeSharedJson(base, { ...base, panes: { w: { left: 'L2' } } }, fromA, byRoom)
    expect(fromB).toEqual({ rooms: { a: { on: true } }, panes: { w: { left: 'L2' } } })
  })

  it('writes over a broken or old stored value with this window changes', () => {
    expect(parseStoredJson('{not json')).toBeUndefined()
    const local = { rooms: { a: { on: true } } }
    expect(mergeSharedJson(undefined, local, undefined, byRoom)).toEqual(local)
    expect(mergeSharedJson(undefined, local, 'old string value', byRoom)).toEqual(local)
    expect(mergeSharedJson(undefined, local, { rooms: 5, panes: { w: 1 } }, byRoom)).toEqual({
      rooms: { a: { on: true } },
      panes: { w: 1 }
    })
  })
})

type Settings = { on: boolean; lastWorktree: Record<string, string> }

function parseSettings(raw: unknown): Settings {
  const record = typeof raw === 'object' && raw !== null ? raw : {}
  const lastWorktree: Record<string, string> = {}
  const saved: unknown = Reflect.get(record, 'lastWorktree')
  if (typeof saved === 'object' && saved !== null) {
    for (const [space, id] of Object.entries(saved)) {
      if (typeof id === 'string') {
        lastWorktree[space] = id
      }
    }
  }
  return { on: Reflect.get(record, 'on') === true, lastWorktree }
}

/** A window: its own copy of the settings, saved through the shared helper. */
function openWindow(storage: Map<string, string>) {
  const shared = createSharedLocalJson({
    key: 'settings',
    parse: parseSettings,
    split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'lastWorktree'),
    storage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => void storage.set(key, value)
    }
  })
  const window = { state: shared.load() }
  shared.connect(
    () => window.state,
    (value) => {
      window.state = value
    }
  )
  const change = (next: Partial<Settings>): void => {
    window.state = { ...window.state, ...next }
    shared.save()
  }
  return { window, change, receive: shared.receive }
}

describe('createSharedLocalJson', () => {
  it('lets two windows change different settings without undoing each other', () => {
    const storage = new Map([['settings', JSON.stringify({ on: false, lastWorktree: {} })]])
    const a = openWindow(storage)
    const b = openWindow(storage)
    a.change({ on: true })
    // B switches workspace with its stale copy, where spaces are still off.
    b.change({ lastWorktree: { ...b.window.state.lastWorktree, s1: 'w1' } })
    expect(parseSettings(parseStoredJson(storage.get('settings')))).toEqual({
      on: true,
      lastWorktree: { s1: 'w1' }
    })
    // B's save took A's change in; A takes B's from the storage event.
    expect(b.window.state.on).toBe(true)
    a.receive(storage.get('settings') ?? null)
    expect(a.window.state).toEqual({ on: true, lastWorktree: { s1: 'w1' } })
  })

  it('starts from defaults when the stored value is broken', () => {
    const storage = new Map([['settings', '{broken']])
    const a = openWindow(storage)
    expect(a.window.state).toEqual({ on: false, lastWorktree: {} })
    a.change({ on: true })
    expect(parseSettings(parseStoredJson(storage.get('settings')))).toEqual({
      on: true,
      lastWorktree: {}
    })
  })
})
