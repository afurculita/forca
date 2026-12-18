import { describe, expect, it } from 'vitest'
import { renameResult, renameTargetFor } from './use-pane-head-rename'

describe('renameTargetFor', () => {
  it('renames a terminal by its own tab id and a chat by its workspace tab id', () => {
    expect(renameTargetFor({ id: 'u1', entityId: 't1', contentType: 'terminal' })).toBe('t1')
    expect(renameTargetFor({ id: 'u2', entityId: 's1', contentType: 'agent-session' })).toBe('u2')
  })

  it('does not rename pages or files', () => {
    expect(renameTargetFor({ id: 'u3', entityId: 'b1', contentType: 'browser' })).toBeNull()
    expect(renameTargetFor({ id: 'u4', entityId: 'f1', contentType: 'editor' })).toBeNull()
  })
})

describe('renameResult', () => {
  it('saves a new name, trimmed', () => {
    expect(renameResult('  api server ', 'zsh', false)).toEqual({ title: 'api server' })
  })

  it('leaves an untouched shown name alone', () => {
    expect(renameResult('zsh ', 'zsh', false)).toBeNull()
  })

  it('clears a custom name when emptied', () => {
    expect(renameResult('   ', 'api server', true)).toEqual({ title: null })
  })
})
