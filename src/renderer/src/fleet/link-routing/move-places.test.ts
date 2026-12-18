import { describe, expect, it } from 'vitest'
import type { SpaceCatalog } from '../spaces/space-workspaces'
import { movePlaces, rankPlaces, RECENT_PLACES, type MovePlace } from './move-places'

function at(worktreeId: string, name: string, spaceName: string, lastActivityAt: number) {
  return { worktreeId, name, spaceName, spaceColor: null, lastActivityAt } satisfies MovePlace
}

describe('movePlaces', () => {
  it('lists every workspace of every space, folder ones too', () => {
    const workspace = (id: string, folder: boolean) => ({
      id,
      displayName: id,
      isPinned: false,
      lastActivityAt: 1,
      folder,
      repoId: folder ? null : 'acme'
    })
    const catalog: SpaceCatalog = {
      bySpace: new Map([
        ['acme', [workspace('main', false)]],
        ['notes', [workspace('folder:n', true)]]
      ]),
      spaceOf: new Map(),
      folderGroups: ['notes']
    }
    const places = movePlaces(catalog, [
      { id: 'acme', name: 'Acme', color: '#f00' },
      { id: 'notes', name: 'Notes', color: '#0f0' }
    ])
    expect(places.map((place) => [place.worktreeId, place.spaceName])).toEqual([
      ['main', 'Acme'],
      ['folder:n', 'Notes']
    ])
  })
})

describe('rankPlaces', () => {
  const places = [
    at('a', 'main', 'Acme', 1),
    at('b', 'fix-login', 'Acme', 5),
    at('c', 'main', 'Payments', 3),
    at('d', 'docs', 'Notes', 9)
  ]

  it('offers the most recent places first, leaving out where the page is', () => {
    const { shown } = rankPlaces(places, '', new Set(['d']))
    expect(shown.map((place) => place.worktreeId)).toEqual(['b', 'c', 'a'])
  })

  it('finds a place by its space and workspace names, best fit first', () => {
    expect(rankPlaces(places, 'pay', new Set()).shown.map((place) => place.worktreeId)).toEqual([
      'c'
    ])
    expect(
      rankPlaces(places, 'acme main', new Set()).shown.map((place) => place.worktreeId)
    ).toEqual(['a'])
    expect(rankPlaces(places, 'login', new Set()).shown.map((place) => place.worktreeId)).toEqual([
      'b'
    ])
    expect(rankPlaces(places, 'zzz', new Set()).shown).toEqual([])
  })

  it('says how many more places there are than it shows', () => {
    const many = Array.from({ length: RECENT_PLACES + 2 }, (_, index) =>
      at(`w${index}`, `w${index}`, 'Acme', index)
    )
    expect(rankPlaces(many, '', new Set()).more).toBe(2)
  })
})
