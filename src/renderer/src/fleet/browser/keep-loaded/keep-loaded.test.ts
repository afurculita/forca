import { describe, expect, it } from 'vitest'
import { keptPageIds, parseKeepLoaded, setKept } from './keep-loaded'

describe('keep loaded', () => {
  it('turns a tab on and off', () => {
    const on = setKept({}, 'tab-1', true)
    expect(on).toEqual({ 'tab-1': true })
    expect(setKept(on, 'tab-1', true)).toBe(on)
    expect(setKept(on, 'tab-1', false)).toEqual({})
  })

  it('lists the pages of kept tabs only', () => {
    const pages = { 'tab-1': [{ id: 'b' }, { id: 'a' }], 'tab-2': [{ id: 'c' }] }
    expect(keptPageIds({ 'tab-1': true, gone: true }, pages)).toEqual(['a', 'b'])
  })

  it('reads only well formed saves', () => {
    expect(parseKeepLoaded({ kept: { a: true, b: 'yes' } })).toEqual({ kept: { a: true } })
    expect(parseKeepLoaded(null)).toEqual({ kept: {} })
  })
})
