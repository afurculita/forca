import { describe, expect, it } from 'vitest'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { lowerRightPanes, roomBottomPaneState, roomHiddenPaneIds } from './room-right-panes'

const leaf = (groupId: string): TabGroupLayoutNode => ({ type: 'leaf', groupId })
// The chat on the left; on the right, R above the bottom pane B, and P beside them.
const layout: TabGroupLayoutNode = {
  type: 'split',
  direction: 'horizontal',
  ratio: 0.4,
  first: leaf('L'),
  second: {
    type: 'split',
    direction: 'horizontal',
    first: {
      type: 'split',
      direction: 'vertical',
      ratio: 0.7,
      first: leaf('R'),
      second: leaf('B')
    },
    second: leaf('P')
  }
}
const view = { chat: 'session:a', left: 'L', right: 'R' }
const tabs = [
  { id: 'aPage', groupId: 'R' },
  { id: 'aTerm', groupId: 'B' },
  { id: 'bPage', groupId: 'P' },
  { id: 'dev', groupId: 'P' }
]
const links = {
  aPage: { chat: 'session:a' },
  aTerm: { chat: 'session:a' },
  bPage: { chat: 'session:b' }
}
const owners = { links, shared: {} }

describe('the parts a room draws', () => {
  it("leaves out parts with only other rooms' tabs, never the main right pane", () => {
    expect(roomHiddenPaneIds({ layout, view, tabs, owners })).toEqual(['P'])
    expect(
      roomHiddenPaneIds({ layout, view: { ...view, chat: 'session:b' }, tabs, owners })
    ).toEqual(['B'])
    expect(
      roomHiddenPaneIds({ layout, view: { ...view, chat: 'session:c' }, tabs, owners })
    ).toEqual(['B', 'P'])
    // A part just made, still empty, shows in every room.
    const empty = tabs.filter((tab) => tab.groupId !== 'P')
    expect(
      roomHiddenPaneIds({ layout, view: { ...view, chat: 'session:b' }, tabs: empty, owners })
    ).toEqual(['B'])
  })

  it('draws a part with a shared tab in every room', () => {
    const shared = { links, shared: { dev: {} } }
    expect(roomHiddenPaneIds({ layout, view, tabs, owners: shared })).toEqual([])
  })

  it('leaves out its lower parts while ⌘J hides them', () => {
    expect(lowerRightPanes(layout, view)).toEqual(['B'])
    expect(roomHiddenPaneIds({ layout, view, tabs, owners, lowerHidden: true })).toEqual(['B', 'P'])
  })

  it('says whether the room has a bottom pane, and whether it is hidden', () => {
    expect(roomBottomPaneState({ layout, view, tabs, owners })).toBe('shown')
    expect(roomBottomPaneState({ layout, view, tabs, owners, lowerHidden: true })).toBe('folded')
    // Room B has nothing in B: no bottom pane for it.
    expect(
      roomBottomPaneState({ layout, view: { ...view, chat: 'session:b' }, tabs, owners })
    ).toBe('none')
    expect(roomBottomPaneState({ layout: leaf('L'), view, tabs, owners })).toBe('none')
  })
})
