import { describe, expect, it } from 'vitest'
import type { ArcRule } from '../../../../../shared/fleet/link-routing'
import type { LinkRule } from '../link-rules'
import { arcImportRows, rulesToImport, SKIP, targetFromValue, targetValue } from './rule-target'

const contains = (value: string) => ({ kind: 'contains', value }) as const

const arcRules: ArcRule[] = [
  {
    match: contains('boxador'),
    destination: { kind: 'space', arcSpaceId: 'A', arcSpaceName: 'Boxador' }
  },
  { match: contains('nuant'), destination: { kind: 'space', arcSpaceId: 'B', arcSpaceName: null } },
  { match: contains('amazonaws.com'), destination: { kind: 'most-recent' } },
  { match: contains('mail'), destination: { kind: 'little-arc' } },
  {
    match: contains('asana'),
    destination: { kind: 'space', arcSpaceId: 'A', arcSpaceName: 'Boxador' }
  }
]

const existing: LinkRule[] = [
  {
    id: 'r',
    enabled: true,
    match: contains('ASANA'),
    target: { kind: 'on-screen' },
    source: 'manual'
  }
]

describe('target values', () => {
  it('round-trips every target', () => {
    for (const target of [
      { kind: 'space', spaceId: 'repo-1' },
      { kind: 'on-screen' },
      { kind: 'link-window' },
      { kind: 'system-browser' }
    ] as const) {
      expect(targetFromValue(targetValue(target))).toEqual(target)
    }
  })

  it('reads skip and junk as no target', () => {
    expect(targetFromValue(SKIP)).toBeNull()
    expect(targetFromValue('space:')).toBeNull()
  })
})

describe('arcImportRows', () => {
  const rows = arcImportRows(arcRules, [{ id: 'box', name: 'boxador ' }], existing)

  it('matches Arc spaces to Forca spaces by name', () => {
    expect(rows[0]?.choice).toBe('space:box')
  })

  it('skips spaces Arc no longer has', () => {
    expect(rows[1]?.choice).toBe(SKIP)
  })

  it('maps the most recent space to the screen and Little Arc to the link window', () => {
    expect(rows[2]?.choice).toBe('on-screen')
    expect(rows[3]?.choice).toBe('link-window')
  })

  it('skips rules Forca already has', () => {
    expect(rows[4]).toMatchObject({ choice: SKIP, duplicate: true })
  })

  it('imports only the rows not skipped', () => {
    expect(rulesToImport(rows)).toEqual([
      { match: contains('boxador'), target: { kind: 'space', spaceId: 'box' }, source: 'arc' },
      { match: contains('amazonaws.com'), target: { kind: 'on-screen' }, source: 'arc' },
      { match: contains('mail'), target: { kind: 'link-window' }, source: 'arc' }
    ])
  })
})
