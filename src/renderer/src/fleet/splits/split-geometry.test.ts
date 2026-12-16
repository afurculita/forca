import { describe, expect, it } from 'vitest'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  evenSplitRatios,
  leafPath,
  nodeAtPath,
  splitBoxes,
  splitGroupIds,
  splitOnSide
} from './split-geometry'

const leaf = (groupId: string): TabGroupLayoutNode => ({ type: 'leaf', groupId })
const cols = (
  first: TabGroupLayoutNode,
  second: TabGroupLayoutNode,
  ratio?: number
): TabGroupLayoutNode => ({ type: 'split', direction: 'horizontal', first, second, ratio })
const rows = (
  first: TabGroupLayoutNode,
  second: TabGroupLayoutNode,
  ratio?: number
): TabGroupLayoutNode => ({ type: 'split', direction: 'vertical', first, second, ratio })

// A | B over C | D  — A on the left, B top right, C bottom right split into C and D.
const grid = cols(leaf('A'), rows(leaf('B'), cols(leaf('C'), leaf('D'))), 0.4)

describe('splitBoxes', () => {
  it('places each split from the divider positions', () => {
    const boxes = splitBoxes(grid)
    expect(boxes.get('A')).toEqual({ x: 0, y: 0, w: 0.4, h: 1 })
    expect(boxes.get('B')).toMatchObject({ x: 0.4, y: 0, h: 0.5 })
    expect(boxes.get('D')).toMatchObject({ y: 0.5, h: 0.5 })
    expect(boxes.get('D')?.x).toBeCloseTo(0.7)
  })
})

describe('splitOnSide', () => {
  it('finds the split beside one in each direction', () => {
    expect(splitOnSide(grid, 'A', 'right')).toBe('B')
    expect(splitOnSide(grid, 'B', 'left')).toBe('A')
    expect(splitOnSide(grid, 'B', 'down')).toBe('C')
    expect(splitOnSide(grid, 'D', 'up')).toBe('B')
    expect(splitOnSide(grid, 'C', 'right')).toBe('D')
    expect(splitOnSide(grid, 'D', 'left')).toBe('C')
  })

  it('returns null at the edge or for an unknown split', () => {
    expect(splitOnSide(grid, 'A', 'left')).toBeNull()
    expect(splitOnSide(grid, 'B', 'up')).toBeNull()
    expect(splitOnSide(grid, 'D', 'right')).toBeNull()
    expect(splitOnSide(grid, 'missing', 'left')).toBeNull()
  })

  it('prefers the split sharing the longest edge when two are as near', () => {
    // A on the left, B (top 70%) and C (bottom 30%) on the right.
    const layout = cols(leaf('A'), rows(leaf('B'), leaf('C'), 0.7))
    expect(splitOnSide(layout, 'A', 'right')).toBe('B')
  })

  it('skips splits that are out of sight', () => {
    expect(splitOnSide(grid, 'A', 'right', (id) => id !== 'B')).toBe('C')
  })
})

describe('evenSplitRatios', () => {
  it('gives three columns a third each', () => {
    const three = cols(leaf('A'), cols(leaf('B'), leaf('C'), 0.8), 0.2)
    expect(evenSplitRatios(three)).toEqual([
      { path: '', ratio: 1 / 3 },
      { path: 'second', ratio: 0.5 }
    ])
  })

  it('counts a column cut into rows as one column', () => {
    expect(evenSplitRatios(grid)).toEqual([
      // A beside two columns (C and D) under B.
      { path: '', ratio: 1 / 3 },
      { path: 'second', ratio: 0.5 },
      { path: 'second.second', ratio: 0.5 }
    ])
  })

  it('names paths from the node it starts at', () => {
    expect(evenSplitRatios(cols(leaf('C'), leaf('D'), 0.9), 'second.second')).toEqual([
      { path: 'second.second', ratio: 0.5 }
    ])
  })

  it('has nothing to even out for one split', () => {
    expect(evenSplitRatios(leaf('A'))).toEqual([])
  })
})

describe('paths and ids', () => {
  it('finds a leaf path and the node at a path', () => {
    expect(leafPath(grid, 'D')).toBe('second.second.second')
    expect(leafPath(grid, 'A')).toBe('first')
    expect(leafPath(leaf('A'), 'A')).toBe('')
    expect(leafPath(grid, 'missing')).toBeNull()
    expect(nodeAtPath(grid, 'second.second.second')).toEqual(leaf('D'))
    expect(nodeAtPath(grid, '')).toBe(grid)
    expect(nodeAtPath(grid, 'first.first')).toBeNull()
  })

  it('lists group ids in tree order', () => {
    expect(splitGroupIds(grid)).toEqual(['A', 'B', 'C', 'D'])
  })
})
