import { describe, expect, it } from 'vitest'
import {
  chatNeedsOwnWorktree,
  chatWorkspaceChoice,
  chatWorktreeName
} from './chat-workspace-choice'

describe('chat workspace choice', () => {
  it('reads unknown values as here', () => {
    expect(chatWorkspaceChoice(undefined)).toBe('here')
    expect(chatWorkspaceChoice('nope')).toBe('here')
    expect(chatWorkspaceChoice('own-when-busy')).toBe('own-when-busy')
  })

  it('gives a chat its own worktree only when the choice and the workspace allow it', () => {
    const idle = { canBranch: true, busy: false }
    const busy = { canBranch: true, busy: true }
    expect(chatNeedsOwnWorktree('here', busy)).toBe(false)
    expect(chatNeedsOwnWorktree('own', idle)).toBe(true)
    expect(chatNeedsOwnWorktree('own-when-busy', idle)).toBe(false)
    expect(chatNeedsOwnWorktree('own-when-busy', busy)).toBe(true)
    expect(chatNeedsOwnWorktree('own', { canBranch: false, busy: true })).toBe(false)
  })

  it('names the worktree after its source', () => {
    expect(chatWorktreeName('forca', 'k3f9')).toBe('forca-chat-k3f9')
    expect(chatWorktreeName('', 'k3f9')).toBe('chat-k3f9')
  })
})
