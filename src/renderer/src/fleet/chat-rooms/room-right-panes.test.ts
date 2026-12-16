import { describe, expect, it } from 'vitest'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { foldBottomPane, liveBottomPane, roomBottomPaneState } from './room-right-panes'

const leaf = (groupId: string): TabGroupLayoutNode => ({ type: 'leaf', groupId })
const panes = { left: 'L', right: 'R' }
// The chat on the left; on the right, R above the bottom pane B.
const withBottom: TabGroupLayoutNode = {
  type: 'split',
  direction: 'horizontal',
  ratio: 0.4,
  first: leaf('L'),
  second: { type: 'split', direction: 'vertical', ratio: 0.7, first: leaf('R'), second: leaf('B') }
}

describe('a room bottom pane', () => {
  it('counts only while it is still on the room’s right side', () => {
    expect(liveBottomPane(withBottom, panes, 'B')).toBe('B')
    expect(liveBottomPane(withBottom, panes, 'R')).toBeNull()
    expect(liveBottomPane(withBottom, panes, 'gone')).toBeNull()
    expect(liveBottomPane(withBottom, panes, undefined)).toBeNull()
  })

  it('says whether there is one and whether it is folded', () => {
    expect(roomBottomPaneState(withBottom, panes, undefined)).toBe('none')
    expect(roomBottomPaneState(withBottom, panes, { groupId: 'B' })).toBe('shown')
    expect(roomBottomPaneState(withBottom, panes, { groupId: 'B', folded: true })).toBe('folded')
    expect(roomBottomPaneState(leaf('L'), panes, { groupId: 'B', folded: true })).toBe('none')
  })

  it('folds by drawing the pane above it alone, leaving the room split where it was', () => {
    expect(foldBottomPane(withBottom, 'B')).toEqual({ ...withBottom, second: leaf('R') })
    expect(foldBottomPane(withBottom, 'R')).toBe(withBottom)
  })

  it('stays drawn when the pane above it is split too, so no other divider moves', () => {
    const splitAbove: TabGroupLayoutNode = {
      ...withBottom,
      second: {
        type: 'split',
        direction: 'vertical',
        first: { type: 'split', direction: 'horizontal', first: leaf('R'), second: leaf('R2') },
        second: leaf('B')
      }
    }
    expect(foldBottomPane(splitAbove, 'B')).toBe(splitAbove)
  })
})
