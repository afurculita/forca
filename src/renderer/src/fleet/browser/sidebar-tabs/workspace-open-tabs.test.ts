import { describe, expect, it } from 'vitest'
import { workspaceOpenTabs } from './workspace-open-tabs'

const page = { id: 'page', entityId: 'bw1', contentType: 'browser' as const }
const shell = { id: 'shell', entityId: 'pty-shell', contentType: 'terminal' as const }
const claudeCli = { id: 'cli', entityId: 'pty-cli', contentType: 'terminal' as const }
const nativeChat = { id: 'native', entityId: 'sess1', contentType: 'agent-session' as const }
const file = { id: 'file', entityId: '/repo/a.ts', contentType: 'editor' as const }
const tabs = [page, shell, claudeCli, nativeChat, file]

const ids = (list: readonly { id: string }[]): string[] => list.map((tab) => tab.id)

describe('workspaceOpenTabs', () => {
  it('lists pages, plain terminals and files, and leaves chats out', () => {
    expect(ids(workspaceOpenTabs(tabs, new Set(['pty-cli']), {}))).toEqual([
      'page',
      'shell',
      'file'
    ])
  })

  it('leaves out tabs a listed chat opened', () => {
    const owners = {
      page: { chat: 'session:sess1' as const, by: 'agent' as const, at: 1 },
      file: { chat: 'tab:cli' as const, by: 'user' as const, at: 2 }
    }
    expect(ids(workspaceOpenTabs(tabs, new Set(['pty-cli']), owners))).toEqual(['shell'])
  })

  it('keeps a tab whose chat is no longer open', () => {
    const owners = { page: { chat: 'session:gone' as const, by: 'agent' as const, at: 1 } }
    expect(ids(workspaceOpenTabs([page], new Set(), owners))).toEqual(['page'])
  })

  it('leaves out shared tabs while a room is listed, since its Shared group shows them', () => {
    const shared = { ids: new Set(['page']), isRoom: (chat: string) => chat === 'session:sess1' }
    expect(ids(workspaceOpenTabs(tabs, new Set(['pty-cli']), {}, shared))).toEqual([
      'shell',
      'file'
    ])
    const noRoom = { ids: new Set(['page']), isRoom: () => false }
    expect(ids(workspaceOpenTabs(tabs, new Set(['pty-cli']), {}, noRoom))).toEqual([
      'page',
      'shell',
      'file'
    ])
  })
})
