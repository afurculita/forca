import { describe, expect, it } from 'vitest'
import {
  dockSpaces,
  groupSpaces,
  NO_GROUP,
  parentRow,
  recentAndBusy,
  sheetFilterCounts,
  stepRow,
  treeRows,
  type NavSection
} from './space-nav-model'

const groups = [
  { id: 'tools', name: 'Tools', tabOrder: 2, parentGroupId: null },
  { id: 'products', name: 'Products', tabOrder: 1, parentGroupId: null },
  { id: 'labs', name: 'Labs', tabOrder: 0, parentGroupId: 'products' },
  { id: 'empty', name: 'Empty', tabOrder: 3, parentGroupId: null },
  { id: 'notes', name: 'Notes', tabOrder: 4, parentGroupId: null }
]
const repos = [
  { id: 'orca', displayName: 'orca', projectGroupId: 'tools', projectGroupOrder: 2 },
  { id: 'listio', displayName: 'listio', projectGroupId: 'products', projectGroupOrder: 5 },
  { id: 'loose-b', displayName: 'loose-b' },
  { id: 'deqo', displayName: 'deqo', projectGroupId: 'products', projectGroupOrder: 1 },
  { id: 'forca', displayName: 'forca', projectGroupId: 'tools', projectGroupOrder: 0 },
  { id: 'lab', displayName: 'lab', projectGroupId: 'labs' },
  { id: 'loose-a', displayName: 'loose-a', projectGroupId: 'deleted-group' }
]

function sections(): NavSection[] {
  return groupSpaces({ repos, groups, folderGroups: ['notes'], noGroupName: 'Not in a group' })
}

describe('groupSpaces', () => {
  it('follows the user’s groups and order, with ungrouped projects last', () => {
    expect(sections().map((section) => [section.name, section.projects.map((p) => p.id)])).toEqual([
      ['Products', ['deqo', 'listio']],
      ['Products / Labs', ['lab']],
      ['Tools', ['forca', 'orca']],
      // A folder group is a space of its own, listed in its group.
      ['Notes', ['notes']],
      // A project whose group is gone counts as ungrouped; project-list order is kept.
      ['Not in a group', ['loose-b', 'loose-a']]
    ])
    expect(sections().at(-1)?.id).toBe(NO_GROUP)
  })
})

describe('treeRows', () => {
  const workspaces = new Map([
    [
      'deqo',
      [
        { id: 'w-main', displayName: 'main' },
        { id: 'w-api', displayName: 'deqo-api' }
      ]
    ],
    ['orca', [{ id: 'w-fix', displayName: 'fix-billing' }]]
  ])
  const keys = (query: string, folded: string[] = [], open: string[] = ['deqo']) =>
    treeRows({
      sections: sections(),
      workspaces,
      folded,
      isOpen: (id) => open.includes(id),
      query
    }).map((row) => row.key)

  it('opens the current project and hides folded groups', () => {
    expect(keys('', ['tools'])).toEqual([
      'g:products',
      'p:deqo',
      'w:w-main',
      'w:w-api',
      'p:listio',
      'g:labs',
      'p:lab',
      'g:tools',
      'g:notes',
      'p:notes',
      'g:',
      'p:loose-b',
      'p:loose-a'
    ])
  })

  it('narrows to matching projects and workspaces, even in folded groups', () => {
    // "billing" matches only a workspace: its project opens to show just that one.
    expect(keys('billing', ['tools'])).toEqual(['g:tools', 'p:orca', 'w:w-fix'])
    // A project name match stays one line.
    expect(keys('LIST')).toEqual(['g:products', 'p:listio'])
    // Words match in any order, across project and workspace names.
    expect(keys('api deqo')).toEqual(['g:products', 'p:deqo', 'w:w-api'])
    expect(keys('nothing-here')).toEqual([])
  })

  it('moves with the arrows and finds a row’s parent', () => {
    const rows = treeRows({
      sections: sections(),
      workspaces,
      folded: [],
      isOpen: (id) => id === 'deqo',
      query: ''
    })
    expect(stepRow(rows, null, 1)).toBe('g:products')
    expect(stepRow(rows, null, -1)).toBe('p:loose-a')
    expect(stepRow(rows, 'p:deqo', 1)).toBe('w:w-main')
    expect(stepRow(rows, 'g:products', -1)).toBe('g:products')
    expect(parentRow(rows, 'w:w-api')).toBe('p:deqo')
    expect(parentRow(rows, 'p:listio')).toBe('g:products')
    expect(parentRow(rows, 'g:products')).toBeNull()
  })
})

describe('dockSpaces', () => {
  const spaces = ['a', 'b', 'c', 'd', 'e', 'f', 'g']

  it('shows pinned spaces first, then busy ones in project order, nothing else', () => {
    expect(
      dockSpaces({ spaces, pinned: ['c', 'gone', 'a', 'c'], busy: new Set(['f', 'a', 'b']) })
    ).toEqual(['c', 'a', 'b', 'f'])
    expect(dockSpaces({ spaces, pinned: [], busy: new Set() })).toEqual([])
  })
})

describe('sheet', () => {
  const status = new Map([
    ['a', { working: true, waiting: 0, lastActivityAt: 10 }],
    ['b', { working: false, waiting: 2, lastActivityAt: 5 }],
    ['c', { working: false, waiting: 0, lastActivityAt: 50 }],
    ['d', { working: false, waiting: 0, lastActivityAt: 0 }]
  ])

  it('counts each filter chip', () => {
    expect(sheetFilterCounts(['a', 'b', 'c', 'd'], status, new Set(['c', 'd']))).toEqual({
      all: 4,
      busy: 2,
      waiting: 1,
      pinned: 2
    })
  })

  it('puts waiting, then working, then recent spaces in Recent & busy', () => {
    expect(recentAndBusy(['a', 'b', 'c', 'd'], status, 3)).toEqual(['b', 'a', 'c'])
    // Busy spaces are never cut off by the limit.
    expect(recentAndBusy(['a', 'b', 'c', 'd'], status, 1)).toEqual(['b', 'a'])
  })
})
