import { describe, expect, it } from 'vitest'
import type {
  Tab,
  TabGroup,
  TabGroupLayoutNode
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import {
  DEFAULT_ROOM_RATIO,
  canAdoptRoomPane,
  canTakeChatPane,
  chatRoomRightPane,
  chatRoomView,
  chatSideTabIds,
  chatSideView,
  clampRoomRatio,
  foldRoomSplit,
  isRoomSplit,
  layoutLeaves,
  matchesTabSearch,
  newChatRoomEntry,
  pickOwnSideTab,
  rightNeighbourLeaf,
  roomSplitPath,
  roomTabSection,
  roomTabsInStripOrder,
  stepTabId,
  type ChatRoomData
} from './chat-room-model'
import { lastTabAmong, parseChatRoomData, pruneChatRooms, withLastTab } from './chat-room-saved'
import { isChatRoomSidePane, neighbourRightPane, roomRightPanes } from './room-right-panes'

const W = 'wt-1'

function tab(id: string, groupId: string, contentType: Tab['contentType'] = 'terminal'): Tab {
  return {
    id,
    entityId: `e-${id}`,
    groupId,
    worktreeId: W,
    contentType,
    label: id,
    customLabel: null,
    color: null,
    sortOrder: 0,
    createdAt: 0
  }
}

function group(id: string, activeTabId: string | null, tabOrder: string[]): TabGroup {
  return { id, worktreeId: W, activeTabId, tabOrder }
}

const tabs = [tab('chatA', 'L'), tab('chatB', 'L'), tab('page1', 'R', 'browser')]
const groups = [group('L', 'chatA', ['chatA', 'chatB']), group('R', 'page1', ['page1'])]
const state = { groupsByWorktree: { [W]: groups }, unifiedTabsByWorktree: { [W]: tabs } }
const data: ChatRoomData = {
  rooms: { 'tab:chatA': newChatRoomEntry() },
  panes: { [W]: { left: 'L', right: 'R' } }
}

describe('chatRoomView', () => {
  it('finds the room whose chat the left pane shows', () => {
    expect(chatRoomView(state, data, W)).toEqual({
      worktreeId: W,
      chat: 'tab:chatA',
      chatTabId: 'chatA',
      left: 'L',
      right: 'R'
    })
  })

  it('is null when the left pane shows a chat that is not a room', () => {
    const other = {
      ...state,
      groupsByWorktree: { [W]: [group('L', 'chatB', ['chatA', 'chatB']), groups[1]!] }
    }
    expect(chatRoomView(other, data, W)).toBeNull()
  })

  it('is null when the right pane is gone or the room is turned off', () => {
    const noRight = { ...state, groupsByWorktree: { [W]: [groups[0]!] } }
    expect(chatRoomView(noRight, data, W)).toBeNull()
    const off = { ...data, rooms: { 'tab:chatA': { ...newChatRoomEntry(), on: false } } }
    expect(chatRoomView(state, off, W)).toBeNull()
  })
})

describe('chatSideView', () => {
  it('finds a plain chat in the left pane too, but not a plain terminal', () => {
    const shownAsChat = { ...tab('chatB', 'L'), viewMode: 'chat' as const }
    const plain = {
      groupsByWorktree: { [W]: [group('L', 'chatB', ['chatA', 'chatB']), groups[1]!] },
      unifiedTabsByWorktree: { [W]: [tabs[0]!, shownAsChat, tabs[2]!] }
    }
    expect(chatSideView(plain, data, W)).toMatchObject({ chat: 'tab:chatB', room: false })
    expect(chatSideView({ ...plain, unifiedTabsByWorktree: { [W]: tabs } }, data, W)).toBeNull()
    expect(chatSideView(state, data, W)).toMatchObject({ chat: 'tab:chatA', room: true })
  })
})

describe('chatSideTabIds', () => {
  it('shows only the chat’s own tabs: never another chat’s, nor tabs no open chat owns', () => {
    const at = 1
    const links = {
      a1: { chat: 'tab:chatA', by: 'agent', at },
      b1: { chat: 'tab:chatB', by: 'agent', at },
      gone1: { chat: 'session:deleted', by: 'agent', at }
    } as const
    const order = ['a1', 'b1', 'gone1', 'loose']
    expect(chatSideTabIds({ order, links, chat: 'tab:chatA' })).toEqual(['a1'])
    expect(chatSideTabIds({ order, links, chat: 'tab:chatB' })).toEqual(['b1'])
  })

  it('shows shared tabs first, in every chat, in their own order', () => {
    const links = { a1: { chat: 'tab:chatA', by: 'agent', at: 1 } } as const
    const order = ['a1', 'dev', 'loose', 'app']
    const shared = { app: { at: 2 }, dev: { at: 3 } }
    expect(chatSideTabIds({ order, links, shared, chat: 'tab:chatA' })).toEqual([
      'dev',
      'app',
      'a1'
    ])
    expect(chatSideTabIds({ order, links, shared, chat: 'tab:chatB' })).toEqual(['dev', 'app'])
  })
})

describe('pickOwnSideTab', () => {
  const order = ['a1', 'b1', 'a2', 'a3']
  it('shows the next own tab after the one that closed, else the one before', () => {
    const pick = (closed: string, own: string[]) =>
      pickOwnSideTab({ previousOrder: order, previousActive: closed, own, lastTabId: null })
    expect(pick('a2', ['a1', 'a3'])).toBe('a3')
    expect(pick('a3', ['a1', 'a2'])).toBe('a2')
    expect(pick('a2', ['a1'])).toBe('a1')
  })

  it('keeps an own tab that is still there, else the last-used, else the last', () => {
    const base = { previousOrder: order, own: ['a1', 'a3'] }
    expect(pickOwnSideTab({ ...base, previousActive: 'a3', lastTabId: null })).toBe('a3')
    expect(pickOwnSideTab({ ...base, previousActive: null, lastTabId: 'a1' })).toBe('a1')
    expect(pickOwnSideTab({ ...base, previousActive: null, lastTabId: 'gone' })).toBe('a3')
    expect(pickOwnSideTab({ ...base, own: [], previousActive: 'a2', lastTabId: null })).toBeNull()
  })
})

describe('chatRoomRightPane', () => {
  it('sends a non-chat tab bound for the left pane to the right pane', () => {
    expect(chatRoomRightPane({ groups, tabs, landing: 'L', isChat: false }, data)).toBe('R')
  })

  it('sends it right for a plain chat in the left pane too, but not for a plain terminal', () => {
    const plainChat = { ...tab('chatB', 'L'), viewMode: 'chat' as const }
    const shown = [group('L', 'chatB', ['chatA', 'chatB']), groups[1]!]
    const route = (chatB: Tab) =>
      chatRoomRightPane(
        { groups: shown, tabs: [tabs[0]!, chatB, tabs[2]!], landing: 'L', isChat: false },
        data
      )
    expect(route(plainChat)).toBe('R')
    expect(route(tab('chatB', 'L'))).toBeUndefined()
    // No room panes in the workspace: upstream's placement.
    expect(
      chatRoomRightPane({ groups, tabs, landing: 'L', isChat: false }, { ...data, panes: {} })
    ).toBeUndefined()
  })

  it('leaves chats and tabs bound elsewhere alone', () => {
    expect(chatRoomRightPane({ groups, tabs, landing: 'L', isChat: true }, data)).toBeUndefined()
    expect(chatRoomRightPane({ groups, tabs, landing: 'R', isChat: false }, data)).toBeUndefined()
  })
})

describe('isChatRoomSidePane', () => {
  it("is true for the room's right pane and parts that hold its tabs, and false elsewhere", () => {
    const withPages = [...groups, group('P', null, [])]
    const inP = [...tabs, tab('p1', 'P')]
    const none = { links: {}, shared: {} }
    const side = (landing: string, owners: Parameters<typeof isChatRoomSidePane>[2] = none) =>
      isChatRoomSidePane({ groups: withPages, tabs: inP, landing }, data, owners)
    expect(side('R')).toBe(true)
    expect(side('P')).toBe(false)
    expect(side('P', { links: { p1: { chat: 'tab:chatA' } }, shared: {} })).toBe(true)
    expect(side('P', { links: {}, shared: { p1: {} } })).toBe(true)
    expect(side('L')).toBe(false)
    expect(
      isChatRoomSidePane({ groups: withPages, tabs, landing: 'R' }, { ...data, panes: {} }, none)
    ).toBe(false)
  })
})

describe('split helpers', () => {
  const layout: TabGroupLayoutNode = {
    type: 'split',
    direction: 'vertical',
    first: { type: 'leaf', groupId: 'top' },
    second: {
      type: 'split',
      direction: 'horizontal',
      ratio: 0.4,
      first: { type: 'leaf', groupId: 'L' },
      second: { type: 'leaf', groupId: 'R' }
    }
  }

  it('names the path of the room split the way the split tree does', () => {
    expect(roomSplitPath(layout, { left: 'L', right: 'R' })).toEqual({
      path: 'second',
      ratio: 0.4
    })
    expect(roomSplitPath(layout, { left: 'R', right: 'L' })).toBeNull()
  })

  it('finds the pane to the right of a group', () => {
    expect(rightNeighbourLeaf(layout, 'L')).toBe('R')
    expect(rightNeighbourLeaf(layout, 'top')).toBeNull()
  })

  it('draws a folded room split as its chat pane alone and leaves other splits as they are', () => {
    const folded = foldRoomSplit(layout, { left: 'L', right: 'R' })
    expect(folded).toEqual({ ...layout, second: { type: 'leaf', groupId: 'L' } })
    expect(foldRoomSplit(layout, { left: 'top', right: 'R' })).toBe(layout)
  })

  it('takes over a neighbour pane only when it is empty or holds only the room tabs', () => {
    expect(canAdoptRoomPane([], false, [])).toBe(true)
    expect(canAdoptRoomPane(['a1'], false, ['a1', 'a2'])).toBe(true)
    expect(canAdoptRoomPane(['a1', 'dev-server'], false, ['a1'])).toBe(false)
    expect(canAdoptRoomPane([], true, [])).toBe(false)
  })

  it('keeps the chat in its pane only when that pane holds nothing but the room’s own', () => {
    const own = new Set(['chatA', 'a1', 'roomB'])
    const isOwn = (id: string) => own.has(id)
    expect(canTakeChatPane(['chatA'], isOwn)).toBe(true)
    expect(canTakeChatPane(['chatA', 'a1', 'roomB'], isOwn)).toBe(true)
    expect(canTakeChatPane(['dev-server', 'chatA'], isOwn)).toBe(false)
  })

  describe('a room whose right side is split', () => {
    const panes = { left: 'L', right: 'R' }
    const splitRoom: TabGroupLayoutNode = {
      type: 'split',
      direction: 'horizontal',
      ratio: 0.4,
      first: { type: 'leaf', groupId: 'L' },
      second: {
        type: 'split',
        direction: 'vertical',
        first: { type: 'leaf', groupId: 'R' },
        second: {
          type: 'split',
          direction: 'horizontal',
          first: { type: 'leaf', groupId: 'R2' },
          second: { type: 'leaf', groupId: 'R3' }
        }
      }
    }

    it('is still the room split, and lists every pane on its right side', () => {
      expect(isRoomSplit(splitRoom, panes)).toBe(true)
      expect(isRoomSplit(splitRoom, { left: 'L', right: 'R3' })).toBe(true)
      expect(isRoomSplit(splitRoom, { left: 'R', right: 'L' })).toBe(false)
      expect(layoutLeaves(splitRoom)).toEqual(['L', 'R', 'R2', 'R3'])
      expect(roomRightPanes(splitRoom, panes)).toEqual(['R', 'R2', 'R3'])
      expect(roomSplitPath(splitRoom, panes)).toEqual({ path: '', ratio: 0.4 })
    })

    it('falls back to the one right pane when the room split is not in the layout', () => {
      expect(roomRightPanes(layout, panes)).toEqual(['R'])
      expect(roomRightPanes(undefined, panes)).toEqual(['R'])
    })

    it('hands a closing pane’s tabs to the pane after it, else the one before', () => {
      expect(neighbourRightPane(['R', 'R2', 'R3'], 'R')).toBe('R2')
      expect(neighbourRightPane(['R', 'R2', 'R3'], 'R3')).toBe('R2')
      expect(neighbourRightPane(['R'], 'R')).toBeNull()
      expect(neighbourRightPane(['R', 'R2'], 'other')).toBeNull()
    })
  })

  it('keeps the chat between 25% and 70%', () => {
    expect(clampRoomRatio(0.1)).toBe(0.25)
    expect(clampRoomRatio(0.9)).toBe(0.7)
    expect(clampRoomRatio(0.5)).toBe(0.5)
    expect(clampRoomRatio(Number.NaN)).toBe(DEFAULT_ROOM_RATIO)
  })
})

describe('tab order and stepping', () => {
  it('orders owned tabs as the strip shows them, then the rest', () => {
    expect(roomTabsInStripOrder({ tabOrder: ['b', 'x', 'a'] }, ['a', 'b', 'c'])).toEqual([
      'b',
      'a',
      'c'
    ])
  })

  it('steps forward and back, wrapping round', () => {
    expect(stepTabId(['a', 'b', 'c'], 'c', 1)).toBe('a')
    expect(stepTabId(['a', 'b', 'c'], 'a', -1)).toBe('c')
    expect(stepTabId(['a', 'b'], null, 1)).toBe('a')
    expect(stepTabId([], 'a', 1)).toBeNull()
  })
})

describe('sections and search', () => {
  it('groups tab kinds into pages, terminals, changes and files', () => {
    expect(roomTabSection('browser')).toBe('pages')
    expect(roomTabSection('terminal')).toBe('terminals')
    expect(roomTabSection('diff')).toBe('changes')
    expect(roomTabSection('editor')).toBe('files')
    expect(roomTabSection('agent-session')).toBeNull()
  })

  it('matches titles without case', () => {
    expect(matchesTabSearch('Checkout Page', 'check')).toBe(true)
    expect(matchesTabSearch('Checkout Page', '  ')).toBe(true)
    expect(matchesTabSearch('Checkout Page', 'tax')).toBe(false)
  })
})

describe('room last tabs', () => {
  it('keeps one last tab per part, newest first', () => {
    const inPartR = (id: string) => ['r1', 'r2'].includes(id)
    expect(withLastTab(['r1', 'b1'], 'r2', inPartR)).toEqual(['r2', 'b1'])
    expect(withLastTab(['r1', 'b1'], 'b1')).toEqual(['b1', 'r1'])
    expect(lastTabAmong({ lastTabs: ['r2', 'b1'] }, ['b0', 'b1'])).toBe('b1')
    expect(lastTabAmong({ lastTabs: ['r2'] }, ['b0'])).toBeNull()
  })
})

describe('parseChatRoomData', () => {
  it('keeps good entries and drops broken ones', () => {
    const parsed = parseChatRoomData({
      rooms: {
        'tab:a': { on: true, ratio: 0.9, lastTabId: 'p', treeOpen: false },
        'bad-key': { on: true },
        'session:s': 'nope'
      },
      panes: { [W]: { left: 'L', right: 'R' }, broken: { left: 1 } }
    })
    expect(parsed).toEqual({
      rooms: { 'tab:a': { on: true, ratio: 0.7, lastTabs: ['p'], treeOpen: false } },
      panes: { [W]: { left: 'L', right: 'R' } }
    })
    expect(parseChatRoomData(undefined)).toEqual({ rooms: {}, panes: {} })
  })

  it("keeps each room's last tab per part, hidden tabs and floating chat", () => {
    const rooms = parseChatRoomData({
      rooms: {
        'session:s': { on: true, lastTabs: ['a', 3, 'b'], tabsHidden: true, floating: true },
        'session:t': { on: true, tabsHidden: 'yes', lastTabId: 'old' }
      }
    }).rooms
    expect(rooms['session:s']).toMatchObject({
      lastTabs: ['a', 'b'],
      tabsHidden: true,
      floating: true
    })
    // An older entry's one last tab is read once; anything not exactly true is dropped.
    expect(rooms['session:t']?.lastTabs).toEqual(['old'])
    expect(rooms['session:t']).not.toHaveProperty('tabsHidden')
  })

  it('keeps the view a room started from, and drops a broken one', () => {
    const rooms = parseChatRoomData({
      rooms: {
        'session:s': { on: true, rootTabId: 'term-1' },
        'session:t': { on: true, rootTabId: 7 }
      }
    }).rooms
    expect(rooms['session:s']?.rootTabId).toBe('term-1')
    expect(rooms['session:t']).not.toHaveProperty('rootTabId')
  })

  it('forgets a terminal chat once its workspace is loaded without it, and keeps the rest', () => {
    const entry = { ...newChatRoomEntry() }
    const rooms = {
      'tab:gone': { ...entry, worktreeId: 'wt' },
      'tab:open': { ...entry, worktreeId: 'wt' },
      'tab:elsewhere': { ...entry, worktreeId: 'other-window' },
      'tab:new': entry,
      'session:s1': entry
    } as const
    const tabs: Record<string, { id: string }[]> = { wt: [{ id: 'open' }, { id: 'new' }] }

    const pruned = pruneChatRooms(
      rooms,
      (worktreeId) => tabs[worktreeId],
      (tabId) => (tabs.wt?.some((tab) => tab.id === tabId) ? 'wt' : null)
    )

    expect(Object.keys(pruned).sort()).toEqual([
      'session:s1',
      'tab:elsewhere',
      'tab:new',
      'tab:open'
    ])
    // A terminal chat seen for the first time learns its workspace.
    expect(pruned['tab:new']?.worktreeId).toBe('wt')
    expect(parseChatRoomData(JSON.parse(JSON.stringify({ rooms: pruned }))).rooms).toEqual(pruned)
    // Nothing left to change: the same object back.
    expect(
      pruneChatRooms(
        pruned,
        (id) => tabs[id],
        () => null
      )
    ).toBe(pruned)
  })
})
