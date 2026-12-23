import { describe, expect, it } from 'vitest'
import { moveSpaceSection, parseSpaceSections, SPACE_SECTION_IDS } from './space-sections'

describe('parseSpaceSections', () => {
  it('keeps a saved order and puts a section new since then after its default neighbour', () => {
    const saved = { order: ['folders', 'chats', 'tabs', 'bogus', 'chats'], hidden: ['tabs', 'x'] }
    expect(parseSpaceSections(saved)).toEqual({
      order: [
        'favorites',
        'links',
        'needsYou',
        'work',
        'folders',
        'chats',
        'threads',
        'children',
        'tabs'
      ],
      hidden: ['tabs']
    })
  })

  it('lists every section exactly once, whatever was saved', () => {
    for (const saved of [undefined, null, 'x', { order: 'x' }, { order: [] }]) {
      expect([...parseSpaceSections(saved).order].sort()).toEqual([...SPACE_SECTION_IDS].sort())
    }
  })
})

describe('moveSpaceSection', () => {
  it('swaps with the neighbour and stops at the ends', () => {
    const sections = parseSpaceSections(undefined)
    expect(moveSpaceSection(sections, 'links', -1).order.slice(0, 2)).toEqual([
      'links',
      'favorites'
    ])
    expect(moveSpaceSection(sections, 'favorites', -1)).toBe(sections)
    expect(moveSpaceSection(sections, 'folders', 1)).toBe(sections)
  })
})
