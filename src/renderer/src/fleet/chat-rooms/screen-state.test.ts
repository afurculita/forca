import { describe, expect, it } from 'vitest'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { isPaneOnScreen } from './screen-model'
import { screenPanesFrom } from './screen-state'

const leaf = (groupId: string): TabGroupLayoutNode => ({ type: 'leaf', groupId })
const split = (first: TabGroupLayoutNode, second: TabGroupLayoutNode): TabGroupLayoutNode => ({
  type: 'split',
  direction: 'horizontal',
  first,
  second,
  ratio: 0.5
})
const room = { left: 'L', right: 'R', chat: 'tab:a' as const }
const roomA = { kind: 'room', chat: 'tab:a' } as const

describe('panes drawn with a room on screen', () => {
  it('are the panes of the room split when it fills the window', () => {
    const panes = screenPanesFrom(split(leaf('term'), split(leaf('L'), leaf('R'))), room)
    expect(panes.roomRegion).toEqual(['L', 'R'])
    expect(isPaneOnScreen(roomA, panes, 'term')).toBe(false)
  })

  it('are every pane when a pane split off the chat pane leaves no room split to fill', () => {
    // The whole layout is drawn then, so a click in the new pane must keep its focus.
    const panes = screenPanesFrom(
      split(leaf('term'), split(split(leaf('side'), leaf('L')), leaf('R'))),
      room
    )
    expect(panes.roomRegion).toEqual(['term', 'side', 'L', 'R'])
    expect(isPaneOnScreen(roomA, panes, 'side')).toBe(true)
  })
})
