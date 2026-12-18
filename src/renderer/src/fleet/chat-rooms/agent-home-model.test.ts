import { describe, expect, it } from 'vitest'
import type {
  Tab,
  TabGroup,
  TabGroupLayoutNode
} from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { agentHomeGroup, agentOwnerOf, agentTerminalHomes, ownerHasRoom } from './agent-home-model'
import type { WorkspaceTabOwners } from './tab-owner-model'

const wt = 'wt'

function tab(id: string, groupId: string, extra: Partial<Tab> = {}): Tab {
  return {
    id,
    groupId,
    worktreeId: wt,
    entityId: id,
    contentType: 'browser',
    label: id,
    customLabel: null,
    color: null,
    sortOrder: 0,
    createdAt: 0,
    ...extra
  } as Tab
}

const group = (id: string): TabGroup =>
  ({ id, worktreeId: wt, activeTabId: null, tabOrder: [] }) as TabGroup

const leaf = (groupId: string): TabGroupLayoutNode => ({ type: 'leaf', groupId })

// Person's pane P | room: chat list L | right side R above bottom B.
const layout: TabGroupLayoutNode = {
  type: 'split',
  direction: 'horizontal',
  first: leaf('P'),
  second: {
    type: 'split',
    direction: 'horizontal',
    first: leaf('L'),
    second: { type: 'split', direction: 'vertical', first: leaf('R'), second: leaf('B') }
  }
}

const chatA = tab('chatA', 'L', { contentType: 'agent-session', entityId: 'a' })
const chatB = tab('chatB', 'L', { contentType: 'agent-session', entityId: 'b' })
const plainTerminal = tab('term', 'P', { contentType: 'terminal' })
const tabs = [chatA, chatB, plainTerminal]
const noOwners: WorkspaceTabOwners = { links: {}, closed: [], shared: {} } as WorkspaceTabOwners

const input = {
  worktreeId: wt,
  groups: ['P', 'L', 'R', 'B'].map(group),
  tabs,
  layout,
  rooms: { rooms: {}, panes: { [wt]: { left: 'L', right: 'R' } } },
  // Chat A made the bottom pane while it was on screen: only its room shows it.
  roomOwnPanes: { 'session:a': ['B'] },
  takesKind: () => true
}

describe('agent views go to their own room', () => {
  it("puts another chat's view on the room's first right-side pane, never the person's pane", () => {
    expect(agentHomeGroup(input, 'session:b')).toBe('R')
  })

  it('skips a part another room made, and a pane that refuses the kind', () => {
    // The main right pane shows in every room, so another room cannot claim it.
    const claimed = { ...input, roomOwnPanes: { 'session:a': ['R', 'B'] } }
    expect(agentHomeGroup(claimed, 'session:b')).toBe('R')
    const refuses = { ...input, takesKind: (id: string) => id !== 'R' }
    expect(agentHomeGroup(refuses, 'session:b')).toBeNull()
    expect(agentHomeGroup({ ...refuses, roomOwnPanes: {} }, 'session:b')).toBe('B')
  })

  it('waits beside its chat, unselected, while the workspace has no room panes', () => {
    const noRoom = { ...input, rooms: { rooms: {}, panes: {} } }
    expect(agentHomeGroup(noRoom, 'session:b')).toBe('L')
  })

  it('leaves a plain terminal chat to the placement it had before', () => {
    expect(ownerHasRoom(tabs, input.rooms, 'tab:term')).toBe(false)
    expect(agentHomeGroup(input, 'tab:term')).toBeNull()
    const asRoom = { rooms: { 'tab:term': { on: true, ratio: 0.5 } }, panes: input.rooms.panes }
    expect(ownerHasRoom(tabs, asRoom as typeof input.rooms, 'tab:term')).toBe(true)
  })

  it("hands a view from a chat's own terminal to that chat, under the terminal", () => {
    const owners = {
      ...noOwners,
      links: { term: { chat: 'session:b', by: 'agent', at: 1 } }
    } as WorkspaceTabOwners
    expect(agentOwnerOf(tabs, owners, input.rooms, 'tab:term')).toEqual({
      owner: 'session:b',
      from: 'term'
    })
    expect(agentOwnerOf(tabs, owners, input.rooms, 'session:b')).toEqual({
      owner: 'session:b',
      from: null
    })
    const { takesKind: _unused, ...rest } = input
    expect(agentTerminalHomes({ ...rest, owners, takes: () => true })).toEqual({
      'session:a': 'R',
      'session:b': 'R',
      'tab:term': 'R'
    })
  })
})
