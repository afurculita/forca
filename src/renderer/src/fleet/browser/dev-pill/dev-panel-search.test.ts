import { describe, expect, it } from 'vitest'
import { matchesQuery } from './dev-panel-search'

describe('matchesQuery', () => {
  it('matches everything when nothing is typed', () => {
    expect(matchesQuery('Server log', '')).toBe(true)
    expect(matchesQuery('Server log', '   ')).toBe(true)
  })

  it('ignores case and needs every word', () => {
    expect(matchesQuery('Show server log output', 'LOG')).toBe(true)
    expect(matchesQuery('Show server log output', 'server out')).toBe(true)
    expect(matchesQuery('Show server log output', 'server phone')).toBe(false)
  })
})
