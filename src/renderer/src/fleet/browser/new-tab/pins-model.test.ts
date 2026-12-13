import { describe, expect, it } from 'vitest'
import {
  defaultPinName,
  isPinned,
  movePin,
  normalizePinUrl,
  parsePins,
  removePin,
  restorePin,
  shiftPin,
  visiblePins,
  type FleetPin
} from './pins-model'
import { fleetProjectScopeKey } from './new-tab-scope'

const pin = (id: string, scope: string | null): FleetPin => ({
  id,
  name: id,
  url: `https://${id}.dev`,
  scope
})
const ids = (pins: readonly FleetPin[]): string[] => pins.map((p) => p.id)

describe('pins model', () => {
  const pins = [pin('a', 'repo:1'), pin('g', null), pin('b', 'repo:2'), pin('c', 'repo:1')]

  it('shows this project’s pins and the everywhere pins, in saved order', () => {
    expect(ids(visiblePins(pins, 'repo:1'))).toEqual(['a', 'g', 'c'])
    expect(ids(visiblePins(pins, 'repo:2'))).toEqual(['g', 'b'])
    expect(ids(visiblePins(pins, null))).toEqual(['g'])
  })

  it('moves a pin before or after another, keeping other projects’ pins', () => {
    expect(ids(movePin(pins, 'c', 'a', 'before'))).toEqual(['c', 'a', 'g', 'b'])
    expect(ids(movePin(pins, 'a', 'c', 'after'))).toEqual(['g', 'b', 'c', 'a'])
    expect(ids(movePin(pins, 'a', 'missing', 'after'))).toEqual(ids(pins))
  })

  it('shifts among the visible pins only', () => {
    // In repo:1 the visible order is a, g, c; moving c left puts it before g.
    expect(ids(visiblePins(shiftPin(pins, 'repo:1', 'c', -1), 'repo:1'))).toEqual(['a', 'c', 'g'])
    expect(ids(shiftPin(pins, 'repo:1', 'a', -1))).toEqual(ids(pins))
  })

  it('removes and restores at the same place', () => {
    const { pins: rest, removed, index } = removePin(pins, 'g')
    expect(ids(rest)).toEqual(['a', 'b', 'c'])
    expect(removed?.id).toBe('g')
    if (removed) {
      expect(ids(restorePin(rest, removed, index))).toEqual(ids(pins))
    }
  })

  it('normalizes typed addresses and names', () => {
    expect(normalizePinUrl('example.com/x')).toBe('https://example.com/x')
    expect(normalizePinUrl('http://localhost:3000')).toBe('http://localhost:3000/')
    expect(normalizePinUrl('   ')).toBeNull()
    expect(defaultPinName('https://www.example.com/a')).toBe('example.com')
  })

  it('finds a pinned URL regardless of a trailing slash or case', () => {
    expect(isPinned(pins, 'repo:1', 'https://A.dev/')).toBe(true)
    expect(isPinned(pins, 'repo:1', 'https://b.dev')).toBe(false)
  })

  it('drops broken saved data', () => {
    expect(parsePins('nope')).toEqual([])
    expect(parsePins([{ id: 'x', name: 'X', url: 'u' }, { id: 1 }, null])).toEqual([
      { id: 'x', name: 'X', url: 'u', scope: null }
    ])
  })
})

describe('fleetProjectScopeKey', () => {
  it('keys git workspaces of one repo together', () => {
    expect(fleetProjectScopeKey('repo-1::/code/app')).toBe('repo:repo-1')
    expect(fleetProjectScopeKey('repo-1::/code/app-feature')).toBe('repo:repo-1')
    expect(fleetProjectScopeKey(null)).toBeNull()
  })
})
