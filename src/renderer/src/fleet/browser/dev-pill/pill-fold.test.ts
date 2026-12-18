import { describe, expect, it } from 'vitest'
import { pillRoomFor, splitTokens } from './pill-fold'

const ids = (list: { id: string }[]): string[] => list.map((token) => token.id)
const make = (...names: string[]): { id: string }[] => names.map((id) => ({ id }))

describe('splitTokens', () => {
  it('shows up to three tokens', () => {
    const { shown, folded } = splitTokens(make('speed', 'routes', 'fakes'))
    expect(ids(shown)).toEqual(['speed', 'routes', 'fakes'])
    expect(folded).toEqual([])
  })

  it('folds the rest past three', () => {
    const { shown, folded } = splitTokens(make('speed', 'routes', 'fakes', 'requests', 'toggles'))
    expect(ids(shown)).toEqual(['speed', 'routes', 'fakes'])
    expect(ids(folded)).toEqual(['requests', 'toggles'])
  })

  it('never folds the public link', () => {
    const { shown, folded } = splitTokens(make('speed', 'routes', 'fakes', 'sizes', 'public'))
    expect(ids(shown)).toEqual(['speed', 'routes', 'public'])
    expect(ids(folded)).toEqual(['fakes', 'sizes'])
  })

  it('folds every token but the public link when the address bar is tight', () => {
    const { shown, folded } = splitTokens(make('speed', 'public', 'fakes'), 'tight')
    expect(ids(shown)).toEqual(['public'])
    expect(ids(folded)).toEqual(['speed', 'fakes'])
    expect(splitTokens(make('speed'), 'narrow').folded).toHaveLength(1)
  })
})

describe('pillRoomFor', () => {
  it('folds tokens first, then shrinks to the dot', () => {
    expect(pillRoomFor(900)).toBe('full')
    expect(pillRoomFor(480)).toBe('tight')
    expect(pillRoomFor(300)).toBe('narrow')
  })
})
