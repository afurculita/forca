import { describe, expect, it } from 'vitest'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatChips, oneLineChips } from './chat-chips-model'
import type { WorkspaceTabOwners } from './tab-owner-model'

const tab = (id: string, groupId: string): Tab => ({
  id,
  groupId,
  worktreeId: 'wt',
  contentType: 'browser',
  entityId: `page-${id}`,
  label: id,
  customLabel: null,
  color: null,
  sortOrder: 0,
  createdAt: 0
})

describe('chat chips', () => {
  it('lists open and closed tabs in the order the chat opened them', () => {
    const owners: WorkspaceTabOwners = {
      shared: {},
      links: {
        late: { chat: 'session:s1', by: 'agent', at: 30 },
        early: { chat: 'session:s1', by: 'user', at: 10 },
        // Gone after a restart and no closed record: nothing to show.
        lost: { chat: 'session:s1', by: 'agent', at: 5 },
        other: { chat: 'session:s2', by: 'agent', at: 1 }
      },
      closed: [
        {
          tabId: 'closed',
          chat: 'session:s1',
          by: 'agent',
          kind: 'browser',
          title: '',
          url: 'https://example.com',
          openedAt: 20,
          closedAt: 40
        },
        {
          tabId: 'term',
          chat: 'session:s1',
          by: 'agent',
          kind: 'terminal',
          title: 'zsh',
          closedAt: 50
        }
      ]
    }
    const chips = chatChips({
      owners,
      chat: 'session:s1',
      tabs: [tab('late', 'side'), tab('early', 'chat'), tab('other', 'chat')],
      browserTabs: [{ id: 'page-late', title: 'Late page', url: 'https://late' }],
      groups: [
        { id: 'chat', activeTabId: 'chat-tab' },
        { id: 'side', activeTabId: 'late' }
      ],
      chatGroupId: 'chat'
    })

    expect(chips.map((chip) => [chip.tabId, chip.open, chip.reopenable, chip.shown])).toEqual([
      ['early', true, false, false],
      ['closed', false, true, false],
      ['late', true, false, true],
      ['term', false, false, false]
    ])
    expect(chips.find((chip) => chip.tabId === 'late')?.title).toBe('Late page')
    expect(chips.find((chip) => chip.tabId === 'closed')?.title).toBe('https://example.com')
    expect(oneLineChips(chips)).toEqual({ visible: [chips[0], chips[2]], hidden: 2 })
  })
})
