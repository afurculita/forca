// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { keybindingMatchesAction } from '../../../../shared/keybindings/matching'
import {
  createAppCommandHandlers,
  type AppShortcutState
} from '@/app-shell/app-commands/app-command-handlers'
import { activeChatToRetitle, retitleChat } from './retitle-chat'

vi.mock('./retitle-chat', () => ({
  activeChatToRetitle: vi.fn(),
  retitleChat: vi.fn(async () => {})
}))

function handlers(workspaceChromeActive = true) {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: chat.retitle reads only workspaceChromeActive and activeWorktreeId; no other shortcut action is reached.
  const state = {
    activeWorktreeId: 'wt-1',
    workspaceChromeActive,
    keybindings: {}
  } as unknown as AppShortcutState
  return createAppCommandHandlers(state, undefined, 'app', true)
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('chat.retitle shortcut', () => {
  it('is Cmd+Alt+Shift+R on macOS and Ctrl+Alt+Shift+R elsewhere', () => {
    const keys = { key: 'R', code: 'KeyR', altKey: true, shiftKey: true }
    expect(keybindingMatchesAction('chat.retitle', { ...keys, metaKey: true }, 'darwin')).toBe(true)
    expect(keybindingMatchesAction('chat.retitle', { ...keys, ctrlKey: true }, 'linux')).toBe(true)
    expect(keybindingMatchesAction('chat.retitle', { ...keys, metaKey: true }, 'linux')).toBe(false)
  })

  it('re-titles the active chat on its host', () => {
    vi.mocked(activeChatToRetitle).mockReturnValue({ sessionId: 'chat-1', host: 'local' })
    expect(handlers().get('chat.retitle')?.()).toBe(true)
    expect(activeChatToRetitle).toHaveBeenCalledWith('wt-1')
    expect(retitleChat).toHaveBeenCalledWith('chat-1', 'local')
  })

  it('leaves the keys alone when the active tab is not a chat', () => {
    vi.mocked(activeChatToRetitle).mockReturnValue(null)
    expect(handlers().get('chat.retitle')?.()).toBe(false)
    expect(retitleChat).not.toHaveBeenCalled()
  })

  it('does nothing outside the workspace view', () => {
    expect(handlers(false).get('chat.retitle')?.()).toBe(false)
    expect(activeChatToRetitle).not.toHaveBeenCalled()
  })
})
