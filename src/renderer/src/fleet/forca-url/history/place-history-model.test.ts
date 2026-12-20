import { describe, expect, it } from 'vitest'
import {
  EMPTY_PLACE_HISTORY,
  samePage,
  stepPlaceHistory,
  visitPlace,
  type Place
} from './place-history-model'

const at = (tabId: string, url: string | null = `forca://w/${tabId}`): Place => ({
  worktreeId: 'w',
  tabId,
  url
})
const visit = (...places: Place[]) => places.reduce(visitPlace, EMPTY_PLACE_HISTORY)
const ids = (places: readonly Place[]) => places.map((place) => place.tabId)
const all = () => true

describe('place history', () => {
  it('records places in order and ignores looking at the same one again', () => {
    const history = visit(at('a'), at('b'), at('b'), at('c'))
    expect(ids(history.entries)).toEqual(['a', 'b', 'c'])
    expect(history.at).toBe(2)
  })

  it('goes back and forward', () => {
    const back = stepPlaceHistory(visit(at('a'), at('b'), at('c')), -1, all)
    expect(back?.place.tabId).toBe('b')
    const forward = back ? stepPlaceHistory(back.history, 1, all) : null
    expect(forward?.place.tabId).toBe('c')
    expect(forward ? stepPlaceHistory(forward.history, 1, all) : 'none').toBeNull()
  })

  it('skips places that cannot be shown', () => {
    const back = stepPlaceHistory(visit(at('a'), at('b'), at('c')), -1, (p) => p.tabId !== 'b')
    expect(back?.place.tabId).toBe('a')
    expect(back?.history.at).toBe(0)
  })

  it('drops the places ahead when a new one is looked at after going back', () => {
    const back = stepPlaceHistory(visit(at('a'), at('b'), at('c')), -1, all)
    const next = back ? visitPlace(back.history, at('d')) : EMPTY_PLACE_HISTORY
    expect(ids(next.entries)).toEqual(['a', 'b', 'd'])
    expect(next.at).toBe(2)
  })

  it('updates the address of a move inside one page instead of adding a place', () => {
    const history = visit(
      at('a'),
      at('s', 'forca://settings/general'),
      at('s', 'forca://settings/appearance'),
      at('p', 'https://example.com/one'),
      at('p', 'https://example.com/two')
    )
    expect(history.entries.map((place) => place.url)).toEqual([
      'forca://w/a',
      'forca://settings/appearance',
      'https://example.com/two'
    ])
  })

  it('adds a place when one tab goes from a Forca page to a web page', () => {
    const history = visit(at('t', 'forca://settings'), at('t', 'https://example.com/'))
    expect(history.entries.map((place) => place.url)).toEqual([
      'forca://settings',
      'https://example.com/'
    ])
  })

  it('tells the same tab in two workspaces apart', () => {
    const history = visit(at('a'), { worktreeId: 'x', tabId: 'a', url: null })
    expect(history.entries).toHaveLength(2)
  })

  it('remembers at most 50 places', () => {
    const many = visit(...Array.from({ length: 60 }, (_, i) => at(`t${i}`)))
    expect(many.entries).toHaveLength(50)
    expect(many.entries[0]?.tabId).toBe('t10')
    expect(many.at).toBe(49)
  })
})

describe('samePage', () => {
  it('matches a Forca page at another section, and only the exact address otherwise', () => {
    expect(samePage('forca://settings/appearance', 'forca://settings')).toBe(true)
    expect(samePage('forca://settings', 'forca://newtab')).toBe(false)
    expect(samePage('https://a.example/', 'https://b.example/')).toBe(false)
    expect(samePage('https://a.example/', 'https://a.example/')).toBe(true)
  })
})
