import { describe, expect, it } from 'vitest'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { filledRoomLayout, isHiddenByFilledRoom } from './chat-room-fill'

describe('a room that fills the window', () => {
  const room: TabGroupLayoutNode = {
    type: 'split',
    direction: 'horizontal',
    ratio: 0.4,
    first: { type: 'leaf', groupId: 'L' },
    second: { type: 'leaf', groupId: 'R' }
  }
  // A terminal pane on the left, the room in the middle, a page pane on the right.
  const layout: TabGroupLayoutNode = {
    type: 'split',
    direction: 'horizontal',
    first: {
      type: 'split',
      direction: 'horizontal',
      first: { type: 'leaf', groupId: 'term' },
      second: room
    },
    second: { type: 'leaf', groupId: 'page' }
  }
  const panes = { left: 'L', right: 'R' }

  it('draws the room split alone, with its place in the real layout', () => {
    expect(filledRoomLayout(layout, panes)).toEqual({ layout: room, path: 'first.second' })
  })

  it('changes nothing when the room is the whole layout or is missing', () => {
    expect(filledRoomLayout(room, panes)).toBeNull()
    expect(filledRoomLayout(layout, { left: 'R', right: 'L' })).toBeNull()
    expect(filledRoomLayout(undefined, panes)).toBeNull()
  })

  it('hides every pane but the room’s two', () => {
    expect(isHiddenByFilledRoom(layout, panes, 'term')).toBe(true)
    expect(isHiddenByFilledRoom(layout, panes, 'page')).toBe(true)
    expect(isHiddenByFilledRoom(layout, panes, 'L')).toBe(false)
    expect(isHiddenByFilledRoom(room, panes, 'term')).toBe(false)
  })

  it('keeps every pane of a split right side when the room fills the window', () => {
    const splitRoom: TabGroupLayoutNode = {
      ...room,
      second: {
        type: 'split',
        direction: 'vertical',
        first: { type: 'leaf', groupId: 'R' },
        second: { type: 'leaf', groupId: 'R2' }
      }
    }
    const withSplit: TabGroupLayoutNode = {
      type: 'split',
      direction: 'horizontal',
      first: { type: 'leaf', groupId: 'term' },
      second: splitRoom
    }
    expect(filledRoomLayout(withSplit, panes)).toEqual({ layout: splitRoom, path: 'second' })
    expect(isHiddenByFilledRoom(withSplit, panes, 'R2')).toBe(false)
    expect(isHiddenByFilledRoom(withSplit, panes, 'term')).toBe(true)
  })
})
