import { describe, expect, it } from 'vitest'
import {
  chatNeedsOwnWorktree,
  chatWorkspaceChoice,
  chatWorktreeName,
  childTitleFromPrompt,
  childWorktreeName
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

  it('titles a child after the first five words of its task', () => {
    expect(childTitleFromPrompt('  try the new\nicon set on the sidebar ')).toBe(
      'try the new icon set'
    )
    expect(childTitleFromPrompt('')).toBeNull()
    expect(childTitleFromPrompt(undefined)).toBeNull()
    expect(childTitleFromPrompt('x'.repeat(80))).toHaveLength(48)
  })

  it('names a child worktree after its title', () => {
    expect(childWorktreeName('try-the-new-icon-set', 'k3f9')).toBe('try-the-new-icon-set-k3f9')
    expect(childWorktreeName('', 'k3f9')).toBe('child-k3f9')
  })
})
