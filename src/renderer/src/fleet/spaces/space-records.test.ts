import { describe, expect, it } from 'vitest'
import {
  addMember,
  clampPaneWidth,
  parseSpaceRecords,
  recordOfRepo,
  removeMember,
  spaceFolderName,
  spaceListEntries,
  spaceOfRepoMap,
  spaceRepoIds,
  type SpaceRecord
} from './space-records'

const repo = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  displayName: id.toUpperCase(),
  badgeColor: `#${id}${id}${id}`,
  ...extra
})

const record = (id: string, extra: Partial<SpaceRecord> = {}): SpaceRecord => ({
  id,
  name: `Space ${id}`,
  color: '#123456',
  icon: null,
  homeRepoId: null,
  members: [],
  ...extra
})

describe('parseSpaceRecords', () => {
  it('keeps good records and drops broken ones', () => {
    expect(
      parseSpaceRecords({
        records: {
          s1: { name: 'Work', color: '#fff', homeRepoId: 'h', members: ['a', 3] },
          bad: { name: 4 }
        },
        personalId: 's1',
        paneWidth: { s1: 400, s2: 'wide' }
      })
    ).toEqual({
      records: {
        s1: { id: 's1', name: 'Work', color: '#fff', icon: null, homeRepoId: 'h', members: ['a'] }
      },
      personalId: 's1',
      paneWidth: { s1: 400 }
    })
    expect(parseSpaceRecords('junk')).toEqual({ records: {}, personalId: null, paneWidth: {} })
  })
})

describe('space membership', () => {
  const records = { s1: record('s1', { homeRepoId: 'h', members: ['a', 'b'] }) }

  it('maps projects to their record, and other projects to themselves', () => {
    const map = spaceOfRepoMap([repo('a'), repo('c'), repo('h')], records)
    expect(map.get('a')).toBe('s1')
    expect(map.get('h')).toBe('s1')
    expect(map.get('c')).toBe('c')
    expect(recordOfRepo(records, 'b')?.id).toBe('s1')
    expect(recordOfRepo(records, 'c')).toBeNull()
  })

  it('lists the space folder first, then members; a lone project is its own space', () => {
    expect(spaceRepoIds(records, 's1')).toEqual(['h', 'a', 'b'])
    expect(spaceRepoIds(records, 'c')).toEqual(['c'])
  })

  it('puts a record where its first project is, and unloaded records last', () => {
    const entries = spaceListEntries([repo('c'), repo('a'), repo('h'), repo('d')], {
      ...records,
      s2: record('s2')
    })
    expect(entries.map((entry) => entry.id)).toEqual(['c', 's1', 'd', 's2'])
    expect(entries[1]).toMatchObject({ displayName: 'Space s1', color: '#hhh' })
  })

  it('shows a record made from a project with that project’s name and colour', () => {
    const made = { a: record('a', { name: 'old', members: ['a', 'b'] }) }
    const [entry] = spaceListEntries([repo('a'), repo('b')], made)
    expect(entry).toMatchObject({ id: 'a', displayName: 'A', color: '#aaa' })
  })

  it('turns a lone project into a record when a folder joins, keeping its id', () => {
    const next = addMember({}, 'a', 'b', repo('a'))
    expect(next.a).toMatchObject({ id: 'a', name: 'A', members: ['a', 'b'], homeRepoId: null })
  })

  it('moves a project out of its old space when it joins another', () => {
    const next = addMember(records, 's2', 'a', undefined)
    expect(next.s1?.members).toEqual(['b'])
    expect(next.s2?.members).toEqual(['a'])
    expect(removeMember(next, 'a').s2?.members).toEqual([])
  })
})

describe('spaceFolderName', () => {
  it('adds " 2", " 3" when the name is taken, ignoring case, and cleans slashes', () => {
    expect(spaceFolderName('Work', [])).toBe('Work')
    expect(spaceFolderName('Work', ['work', 'Work 2'])).toBe('Work 3')
    expect(spaceFolderName('a/b', [])).toBe('a-b')
    expect(spaceFolderName('  ', [])).toBe('Space')
  })
})

describe('clampPaneWidth', () => {
  it('keeps the pane between 260 px and the window less 220 px', () => {
    expect(clampPaneWidth(100, 1200)).toBe(260)
    expect(clampPaneWidth(1100, 1200)).toBe(980)
    expect(clampPaneWidth(500, 1200)).toBe(500)
  })
})
