import { describe, expect, it } from 'vitest'
import { isChatArchived, splitArchived, staleArchiveKeys } from './chat-archive'

describe('isChatArchived', () => {
  it('hides a chat with nothing new since it was archived', () => {
    expect(isChatArchived(200, 100)).toBe(true)
    expect(isChatArchived(100, 100)).toBe(true)
  })

  it('brings a chat back once it does something after the archive', () => {
    expect(isChatArchived(100, 150)).toBe(false)
  })

  it('never hides a chat that was not archived', () => {
    expect(isChatArchived(undefined, 0)).toBe(false)
  })
})

describe('splitArchived', () => {
  it('keeps the order of both lists', () => {
    const chats = [
      { key: 'a', last: 10 },
      { key: 'b', last: 10 },
      { key: 'c', last: 50 },
      { key: 'd', last: 10 }
    ]
    const marks: Record<string, number> = { b: 20, c: 20, d: 20 }
    const { shown, archived } = splitArchived(
      chats,
      (chat) => marks[chat.key],
      (chat) => chat.last
    )
    expect(shown.map((chat) => chat.key)).toEqual(['a', 'c'])
    expect(archived.map((chat) => chat.key)).toEqual(['b', 'd'])
  })
})

describe('staleArchiveKeys', () => {
  it('lists marks whose chat moved on, and keeps marks of chats not loaded', () => {
    const last = new Map([
      ['a', 300],
      ['b', 100]
    ])
    expect(staleArchiveKeys({ a: 200, b: 200, gone: 1 }, last)).toEqual(['a'])
  })
})
