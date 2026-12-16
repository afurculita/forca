import { describe, expect, it } from 'vitest'
import {
  descendantIds,
  lineagePath,
  lineageTree,
  spaceParents,
  spaceTreeSections
} from './space-lineage'

const children: Record<string, string[]> = {
  workspace: ['fleet', 'products'],
  fleet: ['arki'],
  products: ['healthos', 'impressive'],
  loopA: ['loopB'],
  loopB: ['loopA']
}
const childrenOf = (id: string): string[] => children[id] ?? []
const parents = new Map(
  Object.entries(children).flatMap(([parent, kids]) => kids.map((kid) => [kid, parent] as const))
)
const parentOf = (id: string): string | undefined => parents.get(id)

describe('lineageTree', () => {
  it('nests child workspaces under their parents', () => {
    expect(lineageTree(['workspace'], childrenOf)).toEqual([
      { id: 'fleet', children: [{ id: 'arki', children: [] }] },
      {
        id: 'products',
        children: [
          { id: 'healthos', children: [] },
          { id: 'impressive', children: [] }
        ]
      }
    ])
  })

  it('is empty when the roots have no children', () => {
    expect(lineageTree(['arki'], childrenOf)).toEqual([])
  })

  it('stops at a loop and never lists a root as its own child', () => {
    expect(lineageTree(['loopA'], childrenOf)).toEqual([{ id: 'loopB', children: [] }])
  })

  it('nests a root under another root it is the child of', () => {
    // A folder project with a second workspace: both are in the space, one parents the other.
    expect(lineageTree(['workspace', 'fleet'], childrenOf)).toEqual(
      lineageTree(['workspace'], childrenOf)
    )
    expect(lineageTree(['fleet', 'arki'], childrenOf)).toEqual([{ id: 'arki', children: [] }])
  })

  it('shows nothing for roots that only parent each other', () => {
    expect(lineageTree(['loopA', 'loopB'], childrenOf)).toEqual([])
  })
})

describe('lineagePath', () => {
  it('lists the parents, the top one first', () => {
    expect(lineagePath('arki', parentOf)).toEqual(['workspace', 'fleet'])
  })

  it('is empty for a workspace with no parent', () => {
    expect(lineagePath('workspace', parentOf)).toEqual([])
  })

  it('stops at a loop', () => {
    expect(lineagePath('loopA', parentOf)).toEqual(['loopB'])
  })
})

describe('descendantIds', () => {
  it('lists every workspace under a node', () => {
    const [products] = lineageTree(['workspace'], childrenOf).slice(1)
    expect(descendantIds(products)).toEqual(['healthos', 'impressive'])
  })
})

describe('spaceParents', () => {
  // Workspaces are named after their space here: w-fleet lives in space fleet.
  const workspaceParents: Record<string, string> = {
    'w-fleet': 'w-workspace',
    'w-arki': 'w-fleet',
    'w-arki-branch': 'w-arki',
    'w-a': 'w-b',
    'w-b': 'w-a'
  }
  const spaces = ['workspace', 'fleet', 'arki', 'a', 'b', 'alone']
  const parentsOf = spaceParents(
    spaces,
    (space) => (space === 'arki' ? ['w-arki-branch', 'w-arki'] : [`w-${space}`]),
    (id) => workspaceParents[id],
    (id) => (id === 'w-arki-branch' ? 'arki' : id.slice(2))
  )

  it('links each space to the space of its workspace parent', () => {
    expect(parentsOf.get('fleet')).toBe('workspace')
    expect(parentsOf.get('arki')).toBe('fleet')
  })

  it('skips a parent in the same space', () => {
    expect(parentsOf.get('arki')).not.toBe('arki')
  })

  it('drops edges that would loop, and leaves lone spaces alone', () => {
    expect(parentsOf.has('a') && parentsOf.has('b')).toBe(false)
    expect(parentsOf.has('alone')).toBe(false)
  })
})

describe('spaceTreeSections', () => {
  it('lists the tops, then each parent in tree order, then the loose spaces', () => {
    const parentsOf = new Map([
      ['fleet', 'workspace'],
      ['products', 'workspace'],
      ['arki', 'fleet'],
      ['healthos', 'products']
    ])
    const ids = ['workspace', 'fleet', 'products', 'arki', 'healthos', 'alone']
    expect(spaceTreeSections(ids, parentsOf)).toEqual({
      sections: [
        { key: 'top', path: [], spaces: ['workspace'] },
        { key: 'workspace', path: ['workspace'], spaces: ['fleet', 'products'] },
        { key: 'fleet', path: ['workspace', 'fleet'], spaces: ['arki'] },
        { key: 'products', path: ['workspace', 'products'], spaces: ['healthos'] }
      ],
      loose: ['alone']
    })
  })

  it('has no sections when there is no tree', () => {
    expect(spaceTreeSections(['a', 'b'], new Map())).toEqual({ sections: [], loose: ['a', 'b'] })
  })
})
