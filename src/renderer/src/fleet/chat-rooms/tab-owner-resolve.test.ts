import { describe, expect, it } from 'vitest'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { fleetTabOwnerParams } from '../../../../shared/fleet/chat-rooms/tab-owner-ids'
import {
  chatKeyForTab,
  chatKeyFromOwnerIds,
  closedTabSnapshot,
  findBrowserPageTab,
  findOpenedFileOrTerminalTab
} from './tab-owner-resolve'

const tab = (id: string, contentType: Tab['contentType'], entityId = id): Tab => ({
  id,
  entityId,
  groupId: 'g',
  worktreeId: 'wt',
  contentType,
  label: `label ${id}`,
  customLabel: null,
  color: null,
  sortOrder: 0,
  createdAt: 0
})

const state = {
  unifiedTabsByWorktree: { wt: [tab('chat', 'agent-session', 's1'), tab('u1', 'browser', 'bw1')] },
  browserTabsByWorktree: { wt: [{ id: 'bw1', url: 'https://example.com/', title: 'Example' }] },
  browserPagesByWorkspace: { bw1: [{ id: 'page-1' }] },
  openFiles: [{ id: 'file-1', filePath: '/repo/tax.ts' }]
}

describe('owner id resolution', () => {
  it('reads owner ids from the agent environment', () => {
    expect(fleetTabOwnerParams({ ORCA_AGENT_SESSION_ID: 's1', ORCA_TAB_ID: '' })).toEqual({
      ownerAgentSessionId: 's1'
    })
    expect(fleetTabOwnerParams({ ORCA_TAB_ID: 't1' })).toEqual({ ownerTabId: 't1' })
    expect(fleetTabOwnerParams({})).toEqual({})
  })

  it('names a native chat by its session and a terminal chat by its tab', () => {
    expect(chatKeyFromOwnerIds({ ownerAgentSessionId: 's1', ownerTabId: 't1' })).toBe('session:s1')
    expect(chatKeyFromOwnerIds({ ownerTabId: 't1' })).toBe('tab:t1')
    expect(chatKeyFromOwnerIds({})).toBeNull()
    // The same keys come from the chat's own tab, so a CLI owner matches the chat on screen.
    expect(chatKeyForTab(tab('chat', 'agent-session', 's1'))).toBe('session:s1')
    expect(chatKeyForTab(tab('t1', 'terminal'))).toBe('tab:t1')
    expect(chatKeyForTab(tab('b', 'browser'))).toBeNull()
  })

  it('finds the strip tab of a browser page by page id or tab id', () => {
    expect(findBrowserPageTab(state, 'page-1')).toEqual({
      worktreeId: 'wt',
      tab: tab('u1', 'browser', 'bw1')
    })
    expect(findBrowserPageTab(state, 'bw1')?.tab.id).toBe('u1')
    expect(findBrowserPageTab(state, 'missing')).toBeNull()
  })

  it('keeps the URL of a closed page and the path of a closed file', () => {
    expect(closedTabSnapshot(state, tab('u1', 'browser', 'bw1'), 9)).toEqual({
      tabId: 'u1',
      kind: 'browser',
      title: 'Example',
      url: 'https://example.com/',
      closedAt: 9
    })
    expect(closedTabSnapshot(state, tab('f', 'diff', 'file-1'), 9)).toMatchObject({
      kind: 'diff',
      path: '/repo/tax.ts'
    })
  })
})

describe('findOpenedFileOrTerminalTab', () => {
  const tabs = {
    unifiedTabsByWorktree: {
      wt: [
        tab('term', 'terminal', 'pty-1'),
        tab('file', 'editor', 'wt::%2Frepo%2Fsrc%2Findex.ts'),
        tab('other', 'editor', '/repo/src/other.ts')
      ]
    }
  }

  it('finds a terminal by its tab id, and a file by its path in the workspace', () => {
    expect(
      findOpenedFileOrTerminalTab(tabs, { worktreeId: 'wt', terminalTabId: 'pty-1' })?.tab.id
    ).toBe('term')
    expect(
      findOpenedFileOrTerminalTab(tabs, { worktreeId: 'wt', relativePath: 'src/index.ts' })?.tab.id
    ).toBe('file')
    expect(findOpenedFileOrTerminalTab(tabs, { worktreeId: 'wt', relativePath: 'nope.ts' })).toBe(
      null
    )
  })
})
