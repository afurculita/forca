// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { chatPaneKey } from '../../../../shared/agent-session/view/chat-pane-address'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { chatTabForPane, readSidebarTabRows, sidebarTabOrder } from './sidebar-tab-order'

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

const terminal = tab('t1', 'terminal', 'pty-tab-1')
const session = tab('s1', 'agent-session', 'session-1')
const page = tab('p1', 'browser')
const file = tab('f1', 'editor')
const tabs = [terminal, session, page, file]

describe('chatTabForPane', () => {
  it('finds a terminal chat by its terminal and a native chat by its session', () => {
    expect(chatTabForPane(tabs, 'pty-tab-1:leaf-1')).toBe(terminal)
    expect(chatTabForPane(tabs, chatPaneKey('session-1'))).toBe(session)
    expect(chatTabForPane(tabs, chatPaneKey('gone'))).toBeNull()
  })
})

describe('sidebarTabOrder', () => {
  it('keeps the rows order, once each, and skips rows of other workspaces', () => {
    expect(
      sidebarTabOrder(
        [
          { chatPane: chatPaneKey('session-1') },
          { tabId: 'p1' },
          { chatPane: 'other-workspace-tab:leaf' },
          { chatPane: 'pty-tab-1:leaf-1' },
          { tabId: 'p1' },
          { tabId: 'gone' },
          { tabId: 'f1' }
        ],
        tabs
      )
    ).toEqual(['s1', 'p1', 't1', 'f1'])
  })
})

describe('readSidebarTabRows', () => {
  it('reads chat, tree and Tabs list rows inside the sidebar only, top to bottom', () => {
    document.body.innerHTML = `
      <div data-chat-room-tree-row="outside"></div>
      <nav data-forca-space-sidebar="space">
        <div data-forca-space-chat="pty-tab-1:leaf-1"></div>
        <button data-chat-room-tree-row="p1"></button>
        <div data-forca-workspace-open-tab="f1"></div>
      </nav>`
    expect(readSidebarTabRows()).toEqual([
      { chatPane: 'pty-tab-1:leaf-1' },
      { tabId: 'p1' },
      { tabId: 'f1' }
    ])
  })

  it('reads nothing while there is no sidebar', () => {
    document.body.innerHTML = '<div data-forca-workspace-open-tab="f1"></div>'
    expect(readSidebarTabRows()).toEqual([])
  })
})
