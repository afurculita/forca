import { describe, expect, it } from 'vitest'
import { canAddRoomPart, putBackTarget, roomSplitAllowed, showTooBlock } from './room-parts-model'

describe('the parts of a room', () => {
  it('take a new part only while there are fewer than three', () => {
    expect(canAddRoomPart(['R'])).toBe(true)
    expect(canAddRoomPart(['R', 'P2'])).toBe(true)
    expect(canAddRoomPart(['R', 'P2', 'P3'])).toBe(false)
  })

  it('let a tab make a new part beside a part, up to three', () => {
    const left = 'L'
    expect(roomSplitAllowed({ from: 'R', to: 'R', left, parts: ['R'] })).toBe(true)
    expect(roomSplitAllowed({ from: 'R', to: 'P2', left, parts: ['R', 'P2'] })).toBe(true)
    expect(roomSplitAllowed({ from: 'R', to: 'P3', left, parts: ['R', 'P2', 'P3'] })).toBe(false)
    // A tab from outside the room counts too: a fourth part never comes.
    expect(roomSplitAllowed({ from: 'X', to: 'R', left, parts: ['R', 'P2', 'P3'] })).toBe(false)
  })

  it('keep a room tab off the chat side', () => {
    expect(roomSplitAllowed({ from: 'R', to: 'L', left: 'L', parts: ['R'] })).toBe(false)
    // Something else may still split there; that is not a room part.
    expect(roomSplitAllowed({ from: 'X', to: 'L', left: 'L', parts: ['R'] })).toBe(true)
  })

  it("never split a page room's parent on the left", () => {
    const room = { left: 'L', parts: ['R'], root: 'P' }
    expect(roomSplitAllowed({ from: 'R', to: 'P', ...room })).toBe(false)
    expect(roomSplitAllowed({ from: 'X', to: 'P', ...room })).toBe(false)
    expect(roomSplitAllowed({ from: 'X', to: 'R', ...room })).toBe(true)
  })

  it('leave panes outside the room alone', () => {
    expect(roomSplitAllowed({ from: 'X', to: 'Y', left: 'L', parts: ['R', 'P2', 'P3'] })).toBe(true)
  })

  it('put a part back into the one before it, the first into the one after', () => {
    expect(putBackTarget(['R', 'P2', 'P3'], 'P3')).toBe('P2')
    expect(putBackTarget(['R', 'P2', 'P3'], 'P2')).toBe('R')
    expect(putBackTarget(['R', 'P2', 'P3'], 'R')).toBe('P2')
    expect(putBackTarget(['R'], 'R')).toBeNull()
    expect(putBackTarget(['R', 'P2'], 'gone')).toBeNull()
  })
})

describe('Show too', () => {
  it('gives a tab its own part at the end while the room has room for one', () => {
    expect(showTooBlock({ parts: ['R'], from: 'R', tabsInFrom: 2 })).toBeNull()
    expect(showTooBlock({ parts: ['R', 'P2'], from: 'P2', tabsInFrom: 3 })).toBeNull()
    // A tab not on the right side yet comes into the room too.
    expect(showTooBlock({ parts: ['R'], from: 'X', tabsInFrom: 1 })).toBeNull()
  })

  it('does nothing for a tab that is alone in its part', () => {
    expect(showTooBlock({ parts: ['R', 'P2'], from: 'P2', tabsInFrom: 1 })).toBe('alone')
    expect(showTooBlock({ parts: ['R', 'P2', 'P3'], from: 'P3', tabsInFrom: 1 })).toBe('alone')
  })

  it('stops at three parts', () => {
    expect(showTooBlock({ parts: ['R', 'P2', 'P3'], from: 'R', tabsInFrom: 2 })).toBe('full')
  })
})
