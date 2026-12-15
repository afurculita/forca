import { describe, expect, it } from 'vitest'
import { backTarget, isTabOnScreen, quickChatKeyAction } from './quick-chat-model'

const key = (over: Partial<Parameters<typeof quickChatKeyAction>[0]>) =>
  quickChatKeyAction({
    key: 'Enter',
    altKey: false,
    shiftKey: false,
    metaKey: false,
    ctrlKey: false,
    isComposing: false,
    ...over
  })

describe('quickChatKeyAction', () => {
  it('opens on Enter and starts in the background on ⌥Enter', () => {
    expect(key({})).toBe('open')
    expect(key({ altKey: true })).toBe('background')
  })

  it('leaves ⇧Enter, other keys and composing text to the text box', () => {
    expect(key({ shiftKey: true })).toBeNull()
    expect(key({ key: 'a' })).toBeNull()
    expect(key({ isComposing: true })).toBeNull()
    expect(key({ metaKey: true })).toBeNull()
  })
})

describe('backTarget', () => {
  const from = { worktreeId: 'w', tabId: 'old', title: 'Fix tab routing' }

  it('points back at a tab that is still open', () => {
    expect(backTarget(from, new Set(['old', 'new']), 'new')).toEqual(from)
  })

  it('has nowhere to go when that tab closed or is the new chat', () => {
    expect(backTarget(from, new Set(['new']), 'new')).toBeNull()
    expect(backTarget(from, new Set(['old']), 'old')).toBeNull()
    expect(backTarget(undefined, new Set(['old']), 'new')).toBeNull()
  })
})

describe('isTabOnScreen', () => {
  const groups = {
    w: [
      { id: 'g1', activeTabId: 'a' },
      { id: 'g2', activeTabId: 'b' }
    ]
  }

  it("is true only for a pane's shown tab in the workspace on screen", () => {
    expect(
      isTabOnScreen(
        { activeWorktreeId: 'w', groupsByWorktree: groups },
        { worktreeId: 'w', tabId: 'b' }
      )
    ).toBe(true)
    expect(
      isTabOnScreen(
        { activeWorktreeId: 'w', groupsByWorktree: groups },
        { worktreeId: 'w', tabId: 'c' }
      )
    ).toBe(false)
    expect(
      isTabOnScreen(
        { activeWorktreeId: 'x', groupsByWorktree: groups },
        { worktreeId: 'w', tabId: 'a' }
      )
    ).toBe(false)
  })

  it('is false for a tab whose pane a room filling the window hides', () => {
    expect(
      isTabOnScreen(
        { activeWorktreeId: 'w', groupsByWorktree: groups },
        { worktreeId: 'w', tabId: 'b' },
        (groupId) => groupId === 'g2'
      )
    ).toBe(false)
  })
})
