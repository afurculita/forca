import { describe, expect, it } from 'vitest'
import { activeChatFilter, badgeFilterKind, filterChats } from './space-chat-filter'
import type { ChatState } from './spaces-model'

type Chat = { id: string; state: ChatState; doneAt: number | null }

const HOUR = 60 * 60_000
const chats: Chat[] = [
  { id: 'a', state: 'working', doneAt: null },
  { id: 'b', state: 'waiting', doneAt: null },
  { id: 'c', state: 'done', doneAt: 10 * HOUR },
  { id: 'd', state: 'done', doneAt: 1 * HOUR },
  { id: 'e', state: 'working', doneAt: 5 * HOUR },
  { id: 'f', state: 'idle', doneAt: 10 * HOUR }
]

describe('the status badge filter', () => {
  it('filters to working chats, or to finished chats still in Today', () => {
    const keep = (kind: 'working' | 'done') =>
      filterChats(chats, kind, (chat) => chat.doneAt, 11 * HOUR, 2 * HOUR).map((chat) => chat.id)
    expect(keep('working')).toEqual(['a', 'e'])
    // d finished 10 hours ago, past the 2 hour setting.
    expect(keep('done')).toEqual(['c'])
  })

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
