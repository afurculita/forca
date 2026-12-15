import { describe, expect, it } from 'vitest'
import { activeChatFilter, badgeFilterKind } from './space-chat-filter'

describe('the status badge filter', () => {
  it('picks working while anything works, else done, else nothing to filter', () => {
    expect(badgeFilterKind(2, 3)).toBe('working')
    expect(badgeFilterKind(0, 3)).toBe('done')
    expect(badgeFilterKind(0, 0)).toBeNull()
  })

  it('applies only on the project it was set on, so switching project resets it', () => {
    expect(activeChatFilter({ space: 'p1', kind: 'done' }, 'p1')).toBe('done')
    expect(activeChatFilter({ space: 'p1', kind: 'done' }, 'p2')).toBeNull()
    expect(activeChatFilter(null, 'p1')).toBeNull()
  })
})
