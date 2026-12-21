import { describe, expect, it, vi } from 'vitest'

vi.mock('@/store/index', () => ({ useAppStore: { getState: () => ({ ptyIdsByTabId: {} }) } }))
vi.mock('@/lib/agent-session/context/terminal-context-text', () => ({
  readTerminalContextText: () => ''
}))
vi.mock('../tab-chat/tab-chat-terminal-registry', () => ({ getTabChatTerminal: () => undefined }))

const { relativeFolder } = await import('./terminal-title-context')

describe('terminal folder for the AI name', () => {
  it('names the project at its root instead of "."', () => {
    expect(relativeFolder('/Users/a/Boxador/listio', '/Users/a/Boxador/listio')).toBe('listio')
  })

  it('starts a folder inside the project with the project name', () => {
    expect(relativeFolder('/Users/a/listio/apps/web', '/Users/a/listio')).toBe('listio/apps/web')
  })

  it('keeps the last two parts of a folder outside the project', () => {
    expect(relativeFolder('/Users/a/other/tool', '/Users/a/listio')).toBe('other/tool')
    expect(relativeFolder('/Users/a/listio-old', '/Users/a/listio')).toBe('a/listio-old')
  })
})
