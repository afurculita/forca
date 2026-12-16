import { describe, expect, it } from 'vitest'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  hiddenRightPanes,
  liveBottomPane,
  roomBottomPaneState,
  roomHiddenPaneIds
} from './room-right-panes'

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

  it('hides only panes another living chat made, never the main right pane', () => {
    const rightPanes = ['R', 'B', 'C', 'D']
    const byRoom = { 'tab:a': ['B'], 'tab:b': ['C'], 'tab:gone': ['D'], 'tab:x': ['R'] }
    const living = new Set(['tab:a', 'tab:b', 'tab:x'])
    expect(hiddenRightPanes({ rightPanes, mainRight: 'R', chat: 'tab:a', byRoom, living })).toEqual(
      ['C']
    )
    expect(hiddenRightPanes({ rightPanes, mainRight: 'R', chat: 'tab:b', byRoom, living })).toEqual(
      ['B']
    )
  })

  it('leaves out a folded bottom pane of the room on screen as well', () => {
    const view = { ...panes, chat: 'tab:a' }
    const hidden = (bottom: { groupId: string; folded?: true } | undefined) =>
      roomHiddenPaneIds({ layout: withBottom, view, byRoom: {}, living: new Set(), bottom })
    expect(hidden({ groupId: 'B', folded: true })).toEqual(['B'])
    expect(hidden({ groupId: 'B' })).toEqual([])
    expect(hidden(undefined)).toEqual([])
  })
})
