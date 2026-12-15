import { describe, expect, it } from 'vitest'
import { shareMenuChoice } from './shared-tabs-model'

describe('shareMenuChoice', () => {
  it('offers sharing for a tab in the right pane of the room on screen', () => {
    expect(shareMenuChoice({ roomRight: 'g2', tabGroupId: 'g2', shared: false })).toBe('share')
  })

  it('offers giving a shared tab back to the room on screen', () => {
    expect(shareMenuChoice({ roomRight: 'g2', tabGroupId: 'g2', shared: true })).toBe('give')
  })

  it('offers nothing with no room on screen, or for a tab in another pane', () => {
    expect(shareMenuChoice({ roomRight: null, tabGroupId: 'g2', shared: false })).toBeNull()
    expect(shareMenuChoice({ roomRight: 'g2', tabGroupId: 'g1', shared: true })).toBeNull()
    expect(shareMenuChoice({ roomRight: 'g2', tabGroupId: undefined, shared: false })).toBeNull()
  })
})
