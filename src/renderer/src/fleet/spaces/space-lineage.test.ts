import { describe, expect, it } from 'vitest'
import { descendantIds, lineagePath, lineageTree } from './space-lineage'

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
