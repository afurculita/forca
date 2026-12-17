import { describe, expect, it } from 'vitest'
import { chatPaneKey } from '../../../../../shared/agent-session/view/chat-pane-address'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { localPageToCheck, paneTarget, paneWorktreeId, turnEdge } from './page-check-model'

const LEAF = '0f8c3b4e-1d2a-4c5b-8e9f-123456789abc'

function port(portNumber: number, worktreeId: string): WorkspacePort {
  return {
    id: `p-${portNumber}`,
    port: portNumber,
    pid: 10,
    processName: 'node',
    bindHost: '127.0.0.1',
    connectHost: 'localhost',
    protocol: 'http',
    kind: 'workspace',
    owner: {
      worktreeId,
      repoId: 'repo-1',
      displayName: worktreeId,
      path: `/repo/${worktreeId}`,
      confidence: 'cwd'
    }
  }
}

describe('turnEdge', () => {
  it('starts a turn when an agent begins working', () => {
    expect(turnEdge(undefined, { state: 'working' })).toBe('start')
    expect(turnEdge('done', { state: 'working' })).toBe('start')
    expect(turnEdge('blocked', { state: 'working' })).toBe('start')
    expect(turnEdge('working', { state: 'working' })).toBeNull()
  })

  it('ends a turn once, when working gives way to done', () => {
    expect(turnEdge('working', { state: 'done' })).toBe('end')
    expect(turnEdge('blocked', { state: 'done' })).toBe('end')
    expect(turnEdge('done', { state: 'done' })).toBeNull()
    expect(turnEdge(undefined, { state: 'done' })).toBeNull()
  })

  it('drops a turn that was interrupted or ended the session', () => {
    expect(turnEdge('working', { state: 'done', interrupted: true })).toBe('cancel')
    expect(turnEdge('working', { state: 'done', sessionBoundary: true })).toBe('cancel')
  })

  it('leaves waiting and blocked inside the turn', () => {
    expect(turnEdge('working', { state: 'blocked' })).toBeNull()
    expect(turnEdge('working', { state: 'waiting' })).toBeNull()
  })
})

describe('paneTarget and paneWorktreeId', () => {
  it('sends to a chat by its session, and to a terminal by tab and leaf', () => {
    expect(paneTarget(chatPaneKey('s-1'))).toEqual({
      kind: 'structured-session',
      sessionId: 's-1'
    })
    expect(paneTarget(`tab-1:${LEAF}`)).toEqual({ kind: 'terminal', tabId: 'tab-1', leafId: LEAF })
    expect(paneTarget('nonsense')).toBeNull()
  })

  it('finds the workspace that holds the agent', () => {
    const tabs = {
      'wt-a': [{ id: 'u-1', contentType: 'terminal', entityId: 'term-1' }],
      'wt-b': [{ id: 'u-2', contentType: 'agent-session', entityId: 's-9' }]
    }
    expect(paneWorktreeId({}, { kind: 'structured-session', sessionId: 's-9' }, tabs)).toBe('wt-b')
    expect(paneWorktreeId({}, { kind: 'terminal', tabId: 'term-1', leafId: LEAF }, tabs)).toBe(
      'wt-a'
    )
    expect(
      paneWorktreeId({ worktreeId: 'wt-z' }, { kind: 'terminal', tabId: 'x', leafId: LEAF }, tabs)
    ).toBe('wt-z')
    expect(paneWorktreeId({}, { kind: 'structured-session', sessionId: 'none' }, tabs)).toBeNull()
  })
})

describe('localPageToCheck', () => {
  const tabs = [
    { id: 'b-1', url: 'https://example.com/' },
    { id: 'b-2', url: 'http://localhost:4000/', activePageId: 'page-2' },
    { id: 'b-3', url: 'http://localhost:3000/login', activePageId: 'page-3' }
  ]

  it('picks the local page served by this workspace', () => {
    const ports = [port(4000, 'wt-other'), port(3000, 'wt-1')]
    expect(localPageToCheck(tabs, ports, 'wt-1')).toEqual({
      browserPageId: 'page-3',
      url: 'http://localhost:3000/login'
    })
  })

  it('leaves pages served by another workspace or by nothing alone', () => {
    expect(localPageToCheck(tabs, [port(4000, 'wt-other')], 'wt-1')).toBeNull()
    expect(localPageToCheck(tabs, [], 'wt-1')).toBeNull()
    expect(localPageToCheck(undefined, [port(3000, 'wt-1')], 'wt-1')).toBeNull()
  })
})
