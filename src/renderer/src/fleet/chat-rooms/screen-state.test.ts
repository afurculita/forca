import { describe, expect, it } from 'vitest'
import type {
  Tab,
  TabGroup,
  TabGroupLayoutNode
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { isPaneOnScreen } from './screen-model'
import { onScreenTabIds, roomAloneLayout, screenPanesFrom } from './screen-state'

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

describe('the layout drawn with a room on screen alone', () => {
  const roomSplit = split(leaf('L'), leaf('R'))
  // A terminal pane on the left, the room in the middle, a page pane on the right.
  const layout = split(split(leaf('term'), roomSplit), leaf('page'))

  it('is the room split, with its place in the real layout', () => {
    expect(roomAloneLayout(layout, room)).toEqual({ layout: roomSplit, path: 'first.second' })
  })

  it('is null when the room is the whole layout or is missing', () => {
    expect(roomAloneLayout(roomSplit, room)).toBeNull()
    expect(roomAloneLayout(layout, { left: 'R', right: 'L' })).toBeNull()
    expect(roomAloneLayout(undefined, room)).toBeNull()
  })

  it('keeps every pane of a split right side', () => {
    const splitRoom = split(leaf('L'), split(leaf('R'), leaf('R2')))
    expect(roomAloneLayout(split(leaf('term'), splitRoom), room)).toEqual({
      layout: splitRoom,
      path: 'second'
    })
  })
})

describe('the tabs on screen now', () => {
  const W = 'wt-1'
  const tab = (id: string, groupId: string): Tab => ({
    id,
    entityId: `e-${id}`,
    groupId,
    worktreeId: W,
    contentType: 'terminal',
    label: id,
    customLabel: null,
    color: null,
    sortOrder: 0,
    createdAt: 0
  })
  const group = (id: string, activeTabId: string, tabOrder: string[]): TabGroup => ({
    id,
    worktreeId: W,
    activeTabId,
    tabOrder
  })
  // The person's terminal pane, then the room: chat on the left, two parts on the right.
  const state = {
    activeWorktreeId: W,
    layoutByWorktree: { [W]: split(leaf('own'), split(leaf('L'), split(leaf('R'), leaf('R2')))) },
    groupsByWorktree: {
      [W]: [
        group('own', 'mine', ['mine', 'mine2']),
        group('L', 'chat', ['chat']),
        group('R', 'page', ['page']),
        group('R2', 'term', ['term'])
      ]
    },
    unifiedTabsByWorktree: {
      [W]: [
        tab('mine', 'own'),
        tab('mine2', 'own'),
        tab('chat', 'L'),
        tab('page', 'R'),
        tab('term', 'R2')
      ]
    },
    activeGroupIdByWorktree: { [W]: 'R' }
  }
  const base = { state, worktreeId: W, room, split: null, hidden: new Set<string>() }

  it('are the room chat and one tab per part while the room is on screen', () => {
    expect(onScreenTabIds({ ...base, screen: roomA })).toEqual(['chat', 'page', 'term'])
  })

  it('are the person’s own tabs while their panes are on screen', () => {
    expect(onScreenTabIds({ ...base, screen: { kind: 'own' } })).toEqual(['mine'])
  })

  it('leave out panes the drawn layout leaves out', () => {
    expect(onScreenTabIds({ ...base, screen: roomA, hidden: new Set(['R2']) })).toEqual([
      'chat',
      'page'
    ])
  })

  it('are none while another workspace is on screen', () => {
    const other = { ...state, activeWorktreeId: 'wt-2' }
    expect(onScreenTabIds({ ...base, state: other, screen: roomA })).toEqual([])
  })

  it('are the room’s tabs and each own thing a split card shows', () => {
    const shown = onScreenTabIds({
      ...base,
      screen: { kind: 'split', id: 's1' },
      split: {
        id: 's1',
        direction: 'row',
        parts: [
          { kind: 'tab', tabId: 'mine2' },
          { kind: 'room', chat: 'tab:a' }
        ]
      }
    })
    expect(shown).toEqual(['chat', 'page', 'term', 'mine2'])
  })

  it('leave out another chat’s tab selected on the right side (FOR-463)', () => {
    // A new chat B on the left: the right pane still has chat A's page selected, but draws none
    // of it (the side folds). Shared tabs and B's own still count.
    const chatB = { ...room, chat: 'tab:b' as const }
    const owners = { links: { page: { chat: 'tab:a' as const } }, shared: {} }
    const screenB = { kind: 'room', chat: 'tab:b' } as const
    expect(
      onScreenTabIds({ ...base, room: chatB, screen: screenB, owners, hidden: new Set(['R2']) })
    ).toEqual(['chat'])
    expect(
      onScreenTabIds({
        ...base,
        room: chatB,
        screen: screenB,
        owners: { ...owners, shared: { page: true } },
        hidden: new Set(['R2'])
      })
    ).toEqual(['chat', 'page'])
    expect(onScreenTabIds({ ...base, screen: roomA, owners })).toEqual(['chat', 'page', 'term'])
  })

  it('are only the pane of an own thing shown alone (FOR-462)', () => {
    const twoOwn = {
      ...state,
      layoutByWorktree: {
        [W]: split(split(leaf('own'), leaf('own2')), split(leaf('L'), split(leaf('R'), leaf('R2'))))
      },
      groupsByWorktree: {
        [W]: [...state.groupsByWorktree[W], group('own2', 'docs', ['docs'])]
      },
      unifiedTabsByWorktree: { [W]: [...state.unifiedTabsByWorktree[W], tab('docs', 'own2')] }
    }
    const alone = { kind: 'own', shown: ['own'] } as const
    expect(onScreenTabIds({ ...base, state: twoOwn, screen: alone })).toEqual(['mine'])
    expect(onScreenTabIds({ ...base, state: twoOwn, screen: { kind: 'own' } })).toEqual([
      'mine',
      'docs'
    ])
  })
})
