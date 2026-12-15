import { describe, expect, it } from 'vitest'
import {
  canUndoSharedClose,
  shareMenuChoice,
  sharedSlotIds,
  stripTabIds
} from './shared-tabs-model'
import { roomSharedSlots } from './use-room-shared-strip'

describe('shareMenuChoice', () => {
  it('offers sharing for a tab in the right pane of the room on screen', () => {
    expect(shareMenuChoice({ roomRight: 'g2', tabGroupId: 'g2', shared: false })).toBe('share')
  })

  it('offers giving a shared tab back to the room on screen', () => {
    expect(shareMenuChoice({ roomRight: 'g2', tabGroupId: 'g2', shared: true })).toBe('give')
  })

  it('offers nothing with no room on screen, or for a tab in another pane', () => {
    expect(shareMenuChoice({ roomRight: null, tabGroupId: 'g2', shared: false })).toBeNull()
    expect(shareMenuChoice({ roomRight: 'g2', tabGroupId: 'g1', shared: true })).toBeNull()
    expect(shareMenuChoice({ roomRight: 'g2', tabGroupId: undefined, shared: false })).toBeNull()
  })
})

describe('shared section in the strip', () => {
  const items = [
    { id: 'v-a', unifiedTabId: 'a' },
    { id: 'v-b', unifiedTabId: 'b' },
    { id: 'v-c', unifiedTabId: 'c' }
  ]

  it('finds the slots of shared tabs by their unified id', () => {
    expect(sharedSlotIds(items, new Set(['a', 'c']))).toEqual(['v-a', 'v-c'])
    expect(sharedSlotIds(items, new Set())).toEqual([])
  })

  it('marks the last shared slot as the end of the section', () => {
    expect([...roomSharedSlots(['v-a', 'v-b'])]).toEqual([
      ['v-a', 'mid'],
      ['v-b', 'end']
    ])
  })

  it('leaves shared tabs out of a folded strip only', () => {
    const shared = { a: { at: 1 } }
    expect(stripTabIds(['a', 'b'], shared, false)).toEqual(['a', 'b'])
    expect(stripTabIds(['a', 'b'], shared, true)).toEqual(['b'])
  })

  it('offers Undo after closing a shared page or file, not a terminal', () => {
    expect(canUndoSharedClose('browser')).toBe(true)
    expect(canUndoSharedClose('editor')).toBe(true)
    expect(canUndoSharedClose('terminal')).toBe(false)
  })
})
