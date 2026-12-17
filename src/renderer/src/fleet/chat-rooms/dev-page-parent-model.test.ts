import { describe, expect, it } from 'vitest'
import { roomTerminalForPty } from './dev-page-parent-model'

const tabs = [
  { id: 'chat', entityId: 'chat-term', contentType: 'terminal' as const },
  { id: 'server', entityId: 'server-term', contentType: 'terminal' as const },
  { id: 'other', entityId: 'other-term', contentType: 'terminal' as const },
  { id: 'page', entityId: 'page-browser', contentType: 'browser' as const }
]
const ptyIdsByTabId = {
  'chat-term': ['pty-chat'],
  'server-term': ['pty-1', 'pty-2'],
  other: ['pty-x']
}
const links = {
  server: { chat: 'tab:chat' as const },
  other: { chat: 'session:else' as const }
}

describe('roomTerminalForPty', () => {
  it('finds the terminal of the same chat that runs the server', () => {
    expect(
      roomTerminalForPty({ ptyId: 'pty-2', chat: 'tab:chat', tabs, ptyIdsByTabId, links })
    ).toBe('server')
  })

  it('is null for a terminal of another chat or of no chat', () => {
    expect(
      roomTerminalForPty({ ptyId: 'pty-x', chat: 'tab:chat', tabs, ptyIdsByTabId, links })
    ).toBeNull()
    expect(
      roomTerminalForPty({ ptyId: 'pty-1', chat: 'tab:chat', tabs, ptyIdsByTabId, links: {} })
    ).toBeNull()
  })

  it("is null when the server runs in the chat's own terminal, or in no known terminal", () => {
    expect(
      roomTerminalForPty({ ptyId: 'pty-chat', chat: 'tab:chat', tabs, ptyIdsByTabId, links })
    ).toBeNull()
    expect(
      roomTerminalForPty({ ptyId: 'pty-9', chat: 'tab:chat', tabs, ptyIdsByTabId, links })
    ).toBeNull()
  })
})
