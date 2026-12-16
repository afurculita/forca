import { describe, expect, it } from 'vitest'
import { arcSpaceNames, parseArcRules } from './arc-link-rules'

const sidebar = {
  sidebarSyncState: {
    spaceModels: [
      'S1',
      { value: { id: 'S1', title: 'Work', containerIDs: [], profile: {} } },
      'S2',
      { value: { id: 'S2', title: 'Home', containerIDs: [] } }
    ]
  },
  sidebar: { containers: [{ items: [{ id: 'T1', title: 'A tab' }] }] }
}

function rule(component: unknown, destination: unknown) {
  return { id: 'R', sourceComponents: [{ id: 'C', componentType: component }], destination }
}

const toSpace = (id: string) => ({ space: { _0: { space: { _0: id } } } })

describe('arcSpaceNames', () => {
  it('finds spaces, not tabs', () => {
    expect([...arcSpaceNames(sidebar)]).toEqual([
      ['S1', 'Work'],
      ['S2', 'Home']
    ])
  })
})

describe('parseArcRules', () => {
  it('reads contains and equals rules with their space names', () => {
    const routing = {
      rules: [
        rule({ urlMatch: { _0: { contains: {} }, _1: 'linear' } }, toSpace('S1')),
        rule({ urlMatch: { _1: 'https://a.com/x', _0: { equals: {} } } }, toSpace('S2'))
      ],
      version: 1
    }
    expect(parseArcRules(routing, sidebar)).toEqual({
      found: true,
      skipped: 0,
      rules: [
        {
          match: { kind: 'contains', value: 'linear' },
          destination: { kind: 'space', arcSpaceId: 'S1', arcSpaceName: 'Work' }
        },
        {
          match: { kind: 'exact', value: 'https://a.com/x' },
          destination: { kind: 'space', arcSpaceId: 'S2', arcSpaceName: 'Home' }
        }
      ]
    })
  })

  it('keeps rules to deleted spaces, the most recent space and Little Arc', () => {
    const routing = {
      rules: [
        rule({ urlMatch: { _0: { contains: {} }, _1: 'gone' } }, toSpace('S9')),
        rule(
          { urlMatch: { _0: { contains: {} }, _1: 'aws' } },
          { space: { _0: { mostRecent: {} } } }
        ),
        rule({ urlMatch: { _0: { contains: {} }, _1: 'mail' } }, { littleArc: { _0: {} } })
      ]
    }
    const read = parseArcRules(routing, sidebar)
    expect(read.found && read.rules.map((entry) => entry.destination)).toEqual([
      { kind: 'space', arcSpaceId: 'S9', arcSpaceName: null },
      { kind: 'most-recent' },
      { kind: 'little-arc' }
    ])
  })

  it('skips and counts rules it does not understand', () => {
    const routing = {
      rules: [
        rule({ sourceApp: { _0: 'com.tinyspeck.slackmacgap' } }, toSpace('S1')),
        rule({ urlMatch: { _0: { regex: {} }, _1: 'x' } }, toSpace('S1')),
        rule({ urlMatch: { _0: { contains: {} }, _1: 'ok' } }, { somewhereNew: {} })
      ]
    }
    expect(parseArcRules(routing, sidebar)).toEqual({ found: true, rules: [], skipped: 3 })
  })

  it('says not found for a file without rules', () => {
    expect(parseArcRules({}, sidebar)).toEqual({ found: false })
    expect(parseArcRules(null, null)).toEqual({ found: false })
  })
})
