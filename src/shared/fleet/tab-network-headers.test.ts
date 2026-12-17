import { describe, expect, it } from 'vitest'
import { headerProblem, parseTabHeaders, withExtraHeaders } from './tab-network-headers'

describe('tab headers', () => {
  it('accepts tokens and refuses names Chromium owns or values with line breaks', () => {
    expect(headerProblem({ name: 'Authorization', value: 'Bearer abc' })).toBeNull()
    expect(headerProblem({ name: 'X Debug', value: '1' })).toBe('name')
    expect(headerProblem({ name: 'Host', value: 'a' })).toBe('not-allowed')
    expect(headerProblem({ name: 'X-Debug', value: 'a\r\nInjected: 1' })).toBe('value')
  })

  it('keeps the last header of a name, in any case', () => {
    expect(
      parseTabHeaders([
        { name: 'x-flag', value: 'a' },
        { name: 'X-Flag', value: 'b' }
      ])
    ).toEqual([{ name: 'X-Flag', value: 'b' }])
    expect(parseTabHeaders('X-Flag: a')).toBeNull()
  })

  it('replaces a request header of the same name and keeps the others', () => {
    expect(
      withExtraHeaders({ accept: '*/*', 'X-Flag': 'old' }, [{ name: 'x-flag', value: 'new' }])
    ).toEqual([
      { name: 'accept', value: '*/*' },
      { name: 'x-flag', value: 'new' }
    ])
  })
})
