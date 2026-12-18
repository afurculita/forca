import { describe, expect, it } from 'vitest'
import { roomTabRows, roomTree, type RoomTreeNode } from './room-tree-model'
import type { ChatKey, TabOwnerLink, WorkspaceTabOwners } from './tab-owner-model'

const CHAT: ChatKey = 'session:a'

/** Links from `[tabId, parent?]` pairs, opened in that order. */
function owners(
  entries: readonly [string, string?][],
  extra: Record<string, TabOwnerLink> = {}
): WorkspaceTabOwners {
  const links: Record<string, TabOwnerLink> = {}
  entries.forEach(([tabId, from], index) => {
    links[tabId] = { chat: CHAT, by: 'user', at: index + 1, ...(from ? { from } : {}) }
  })
  return { links: { ...links, ...extra }, closed: [], shared: {} }
}

/** The tree as nested ids, easier to read in expectations. */
type Shape = (string | [string, Shape])[]
function shape(tree: readonly RoomTreeNode[]): Shape {
  return tree.map((node) =>
    node.children.length ? [node.tabId, shape(node.children)] : node.tabId
  )
}

// The room from the mockup: a chat that opened a page, a file and a dev server.
const ROOM = owners([
  ['page'],
  ['link', 'page'],
  ['file'],
  ['diff', 'file'],
  ['server'],
  ['preview', 'server'],
  ['tests'],
  ['spec', 'tests']
])

describe('room tree', () => {
  it('nests each view under the view it was opened from, oldest first', () => {
    expect(shape(roomTree(ROOM, CHAT))).toEqual([
      ['page', ['link']],
      ['file', ['diff']],
      ['server', ['preview']],
      ['tests', ['spec']]
    ])
  })

  it('leaves out other chats and puts a view whose parent is not open under the nearest open one', () => {
    const state = owners([['a'], ['b', 'a'], ['c', 'b']], {
      theirs: { chat: 'session:b', by: 'user', at: 9 }
    })
    expect(shape(roomTree(state, CHAT, new Set(['a', 'c'])))).toEqual([['a', ['c']]])
    expect(shape(roomTree(state, CHAT, new Set(['c'])))).toEqual(['c'])
  })

  it('shows every view of a broken saved loop at the top', () => {
    const state = owners([
      ['x', 'y'],
      ['y', 'x'],
      ['z', 'y']
    ])
    expect(shape(roomTree(state, CHAT))).toEqual(['x', 'y', 'z'])
  })
})

describe('flat room rows', () => {
  const panes = [
    { id: 'left', tabOrder: ['chat'] },
    { id: 'right', tabOrder: ['page', 'theirs', 'file', 'server'] },
    { id: 'below', tabOrder: ['tests', 'spec'] }
  ]

  it('lists the tabs flat, in the tab row order, with no nesting', () => {
    expect(roomTabRows(['server', 'file', 'page'], panes, ['right'])).toEqual([
      ['page', 'file', 'server']
    ])
  })

  it('makes one list per pane, the room panes first in their order', () => {
    expect(roomTabRows(['spec', 'page', 'tests', 'file'], panes, ['below', 'right'])).toEqual([
      ['tests', 'spec'],
      ['page', 'file']
    ])
  })

  it('puts tabs in other panes after the room panes, and tabs in no pane last', () => {
    expect(roomTabRows(['page', 'chat', 'lost'], panes, ['right'])).toEqual([
      ['page'],
      ['chat'],
      ['lost']
    ])
  })

  it('never folds: every tab gets a row', () => {
    const many = Array.from({ length: 12 }, (_, index) => `t${index}`)
    expect(roomTabRows(many, [{ id: 'right', tabOrder: many }], ['right'])).toEqual([many])
  })
})
