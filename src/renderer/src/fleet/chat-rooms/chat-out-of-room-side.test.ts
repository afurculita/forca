import { describe, expect, it } from 'vitest'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { isRoomSidePane, paneOutsideRoom } from './chat-out-of-room-side'

const leaf = (groupId: string): TabGroupLayoutNode => ({ type: 'leaf', groupId })
const panes = { left: 'L', right: 'R' }
// Two of the person's panes (W1, W2), then the room: chat on the left, R above its bottom pane B.
const layout: TabGroupLayoutNode = {
  type: 'split',
  direction: 'horizontal',
  ratio: 0.5,
  first: {
    type: 'split',
    direction: 'horizontal',
    ratio: 0.5,
    first: leaf('W1'),
    second: leaf('W2')
  },
  second: {
    type: 'split',
    direction: 'horizontal',
    ratio: 0.4,
    first: leaf('L'),
    second: {
      type: 'split',
      direction: 'vertical',
      ratio: 0.7,
      first: leaf('R'),
      second: leaf('B')
    }
  }
}

describe('a room side pane', () => {
  it('is the right pane or a split of it, never the chat pane or the person’s panes', () => {
    expect(isRoomSidePane(layout, panes, 'R')).toBe(true)
    expect(isRoomSidePane(layout, panes, 'B')).toBe(true)
    expect(isRoomSidePane(layout, panes, 'L')).toBe(false)
    expect(isRoomSidePane(layout, panes, 'W1')).toBe(false)
    expect(isRoomSidePane(layout, undefined, 'R')).toBe(false)
  })
})

describe('a pane outside the room', () => {
  it('is the first of the person’s own panes', () => {
    expect(paneOutsideRoom(layout, panes)).toBe('W1')
  })

  it('is none when the room fills the layout', () => {
    expect(paneOutsideRoom(layout.type === 'split' ? layout.second : layout, panes)).toBeNull()
    expect(paneOutsideRoom(undefined, panes)).toBeNull()
  })
})
