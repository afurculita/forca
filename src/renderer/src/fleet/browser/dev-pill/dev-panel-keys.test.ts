import { describe, expect, it } from 'vitest'
import { tileStep } from './dev-panel-keys'

// The panel's groups: Look & debug (4), Change & test (7), Share (5).
const SIZES = [4, 7, 5]

describe('tileStep', () => {
  it('moves along a row and into the next group', () => {
    expect(tileStep(SIZES, { grid: 0, index: 1 }, 'ArrowRight')).toEqual({ grid: 0, index: 2 })
    expect(tileStep(SIZES, { grid: 0, index: 3 }, 'ArrowRight')).toEqual({ grid: 1, index: 0 })
    expect(tileStep(SIZES, { grid: 1, index: 0 }, 'ArrowLeft')).toEqual({ grid: 0, index: 3 })
    expect(tileStep(SIZES, { grid: 2, index: 4 }, 'ArrowRight')).toBeNull()
  })

  it('moves between rows at the same column', () => {
    expect(tileStep(SIZES, { grid: 0, index: 2 }, 'ArrowDown')).toEqual({ grid: 1, index: 2 })
    expect(tileStep(SIZES, { grid: 1, index: 3 }, 'ArrowDown')).toEqual({ grid: 1, index: 6 })
    expect(tileStep(SIZES, { grid: 1, index: 5 }, 'ArrowUp')).toEqual({ grid: 1, index: 1 })
    expect(tileStep(SIZES, { grid: 2, index: 3 }, 'ArrowUp')).toEqual({ grid: 1, index: 6 })
    expect(tileStep(SIZES, { grid: 1, index: 1 }, 'ArrowUp')).toEqual({ grid: 0, index: 1 })
  })

  it('leaves the edges and other keys to the menu', () => {
    expect(tileStep(SIZES, { grid: 0, index: 0 }, 'ArrowUp')).toBeNull()
    expect(tileStep(SIZES, { grid: 2, index: 4 }, 'ArrowDown')).toBeNull()
    expect(tileStep(SIZES, { grid: 0, index: 0 }, 'Enter')).toBeNull()
  })

  it('skips a group the search emptied', () => {
    expect(tileStep([2, 0, 3], { grid: 0, index: 1 }, 'ArrowRight')).toEqual({
      grid: 2,
      index: 0
    })
  })
})
