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
    expect(ids(workspaceOpenTabs(tabs, new Set(['pty-cli']), {}, new Set()))).toEqual([
      'page',
      'shell',
      'file'
    ])
  })

  it('leaves out tabs a listed chat opened, and pinned tabs', () => {
    const owners = {
      page: { chat: 'session:sess1' as const, by: 'agent' as const, at: 1 },
      file: { chat: 'tab:cli' as const, by: 'user' as const, at: 2 }
    }
    expect(ids(workspaceOpenTabs(tabs, new Set(['pty-cli']), owners, new Set(['shell'])))).toEqual(
      []
    )
  })

  it('keeps a tab whose chat is no longer open', () => {
    const owners = { page: { chat: 'session:gone' as const, by: 'agent' as const, at: 1 } }
    expect(ids(workspaceOpenTabs([page], new Set(), owners, new Set()))).toEqual(['page'])
  })
})
