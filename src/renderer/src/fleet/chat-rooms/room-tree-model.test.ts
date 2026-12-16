import { describe, expect, it } from 'vitest'
import {
  foldRoomTree,
  roomTabAncestors,
  roomTree,
  roomTreeOrder,
  ROOM_ROOT_LEVEL,
  type RoomFoldOptions,
  type RoomTreeNode,
  type RoomTreeRow
} from './room-tree-model'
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

function fold(tree: readonly RoomTreeNode[], options: Partial<RoomFoldOptions> = {}) {
  return foldRoomTree(tree, {
    onScreen: [],
    keep: new Set(),
    newest: 2,
    openLevels: new Set(),
    ...options
  }).map((row: RoomTreeRow) =>
    row.kind === 'more'
      ? `${'  '.repeat(row.depth)}${row.count} more`
      : `${'  '.repeat(row.depth)}${row.tabId}${row.expanded ? ' v' : ''}${row.foldedCount ? ` +${row.foldedCount}` : ''}`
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

  it('lists views in sidebar order and gives the path above a view', () => {
    const tree = roomTree(ROOM, CHAT)
    expect(roomTreeOrder(tree)).toEqual([
      'page',
      'link',
      'file',
      'diff',
      'server',
      'preview',
      'tests',
      'spec'
    ])
    expect(roomTabAncestors(tree, 'preview')).toEqual(['server'])
    expect(roomTabAncestors(tree, 'page')).toEqual([])
    expect(roomTabAncestors(tree, 'nope')).toBeNull()
  })
})

describe('folded room tree', () => {
  const tree = roomTree(ROOM, CHAT)

  it('opens the path to what is on screen and folds the rest', () => {
    expect(fold(tree, { onScreen: ['link'] })).toEqual([
      'page v',
      '  link',
      'server +1',
      'tests +1',
      '1 more'
    ])
  })

  it('shows all views of a level once its "more" row is opened', () => {
    expect(fold(tree, { onScreen: ['link'], openLevels: new Set([ROOM_ROOT_LEVEL]) })).toEqual([
      'page v',
      '  link',
      'file +1',
      'server +1',
      'tests +1'
    ])
  })

  it('keeps running and new views visible, with the path to them open', () => {
    expect(fold(tree, { onScreen: ['link'], keep: new Set(['diff']), newest: 0 })).toEqual([
      'page v',
      '  link',
      'file v',
      '  diff',
      '2 more'
    ])
  })

  it('shows only the path when no newest views are kept', () => {
    expect(fold(tree, { onScreen: ['spec'], newest: 0 })).toEqual(['tests v', '  spec', '3 more'])
  })

  it('folds a deep branch into one "+N" count', () => {
    const deep = roomTree(owners([['a'], ['b', 'a'], ['c', 'b'], ['d', 'c']]), CHAT)
    expect(fold(deep)).toEqual(['a +3'])
    // The view on screen shows its own children too.
    expect(fold(deep, { onScreen: ['c'] })).toEqual(['a v', '  b v', '    c v', '      d'])
    expect(fold(deep, { onScreen: ['b'] })).toEqual(['a v', '  b v', '    c +1'])
  })

  it('shows nothing for an empty room', () => {
    expect(fold([])).toEqual([])
  })
})
