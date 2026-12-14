import { describe, expect, it } from 'vitest'
import { dockedSpaces } from './spaces-model'
import { dockPreview, dockSlotAt, dropOnDock, unpinFromDock } from './dock-drag-model'

describe('dock drag', () => {
  it('finds the slot under the pointer, clamped to the ends', () => {
    expect(dockSlotAt(12, 12, 32, 4)).toBe(0)
    expect(dockSlotAt(60, 12, 32, 4)).toBe(2)
    expect(dockSlotAt(-50, 12, 32, 4)).toBe(0)
    expect(dockSlotAt(900, 12, 32, 4)).toBe(3)
    expect(dockSlotAt(900, 12, 32, 1)).toBe(0)
  })

  it('reorders the pins; the saved order is what ⌘1–9 follows', () => {
    const spaces = ['a', 'b', 'c', 'd']
    const docked = ['a', 'b', 'c']
    // Drag c to the front.
    expect(dropOnDock({ docked, spaces, dock: docked, id: 'c', index: 0 })).toEqual(['c', 'a', 'b'])
    // Drag a to the end.
    expect(dropOnDock({ docked, spaces, dock: docked, id: 'a', index: 2 })).toEqual(['b', 'c', 'a'])
  })

  it('pins a project dropped from the tree at that spot, and a busy one dragged within the dock', () => {
    const spaces = ['a', 'b', 'c', 'x', 'y']
    // a, b pinned; x busy (shown after the pins).
    const dock = ['a', 'b', 'x']
    expect(dropOnDock({ docked: ['a', 'b'], spaces, dock, id: 'y', index: 1 })).toEqual([
      'a',
      'y',
      'b'
    ])
    // Dropped among the busy ones: pinned after the other pins.
    expect(dropOnDock({ docked: ['a', 'b'], spaces, dock, id: 'y', index: 3 })).toEqual([
      'a',
      'b',
      'y'
    ])
    expect(dropOnDock({ docked: ['a', 'b'], spaces, dock, id: 'x', index: 0 })).toEqual([
      'x',
      'a',
      'b'
    ])
  })

  it('keeps pins the dock does not show, and starts from the default dock when nothing is saved', () => {
    const spaces = ['a', 'b', 'c', 'd', 'e', 'f']
    expect(
      dropOnDock({ docked: ['a', 'gone', 'b'], spaces, dock: ['a', 'b'], id: 'c', index: 0 })
    ).toEqual(['c', 'a', 'b', 'gone'])
    const dock = dockedSpaces(null, spaces)
    expect(dropOnDock({ docked: null, spaces, dock, id: 'f', index: 0 })).toEqual(['f', ...dock])
  })

  it('unpins, and previews a move without saving it', () => {
    expect(unpinFromDock(['a', 'b', 'c'], ['a', 'b', 'c'], 'b')).toEqual(['a', 'c'])
    expect(unpinFromDock(null, ['a', 'b'], 'a')).toEqual(['b'])
    expect(dockPreview(['a', 'b', 'c'], 'a', 1)).toEqual(['b', 'a', 'c'])
    expect(dockPreview(['a', 'b'], 'z', 9)).toEqual(['a', 'b', 'z'])
  })
})
