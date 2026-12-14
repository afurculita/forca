import { describe, expect, it } from 'vitest'
import type { RoomTabSection } from './chat-room-model'
import {
  BUILT_IN_RUN_DEFAULT,
  countTabsBySection,
  effectiveRunDefault,
  isFreshChatTab,
  parseRoomOffer,
  parseRunDefault,
  shouldApplyRunDefault,
  shouldOfferRoom,
  tabCountsPhrase
} from './chat-room-start-model'

const WORDS: Record<RoomTabSection, [string, string]> = {
  pages: ['page', 'pages'],
  terminals: ['terminal', 'terminals'],
  changes: ['change view', 'change views'],
  files: ['file', 'files']
}
const word = (section: RoomTabSection, count: number): string =>
  count === 1 ? `a ${WORDS[section][0]}` : `${count} ${WORDS[section][1]}`
const join = (parts: string[]): string =>
  new Intl.ListFormat('en', { type: 'conjunction' }).format(parts)

describe('the room offer', () => {
  const offer = { off: false, asked: [] }

  it('says what the chat opened, one or many of each kind, in the room order', () => {
    const counts = countTabsBySection(['terminal', 'browser', 'browser', 'agent-session'])
    expect(tabCountsPhrase(counts, word, join)).toBe('2 pages and a terminal')
    expect(
      tabCountsPhrase(countTabsBySection(['editor', 'diff', 'browser', 'simulator']), word, join)
    ).toBe('2 pages, a change view, and a file')
    expect(tabCountsPhrase(countTabsBySection(['terminal']), word, join)).toBe('a terminal')
  })

  it('shows from the third open tab, never for a room', () => {
    const chat = 'session:s1' as const
    expect(shouldOfferRoom({ isRoom: false, openTabCount: 2, offer, chat })).toBe(false)
    expect(shouldOfferRoom({ isRoom: false, openTabCount: 3, offer, chat })).toBe(true)
    expect(shouldOfferRoom({ isRoom: true, openTabCount: 5, offer, chat })).toBe(false)
  })

  it('asks once per chat, whatever the answer was', () => {
    const asked = { off: false, asked: ['session:s1' as const] }
    expect(
      shouldOfferRoom({ isRoom: false, openTabCount: 4, offer: asked, chat: 'session:s1' })
    ).toBe(false)
    expect(shouldOfferRoom({ isRoom: false, openTabCount: 4, offer: asked, chat: 'tab:t2' })).toBe(
      true
    )
  })

  it('stays quiet when turned off', () => {
    expect(
      shouldOfferRoom({
        isRoom: false,
        openTabCount: 9,
        offer: { off: true, asked: [] },
        chat: 'tab:t1'
      })
    ).toBe(false)
  })

  it('reads saved data and drops what is not a chat', () => {
    expect(parseRoomOffer({ off: true, asked: ['tab:a', 'junk', 3, 'session:b'] })).toEqual({
      off: true,
      asked: ['tab:a', 'session:b']
    })
    expect(parseRoomOffer('broken')).toEqual({ off: false, asked: [] })
  })
})

describe('the default for new chats', () => {
  it('is the built-in one until the person picks', () => {
    expect(BUILT_IN_RUN_DEFAULT).toBe('chat')
    expect(effectiveRunDefault(null)).toBe('chat')
    expect(effectiveRunDefault(null, 'room')).toBe('room')
  })

  it('keeps a pick when the built-in default changes', () => {
    expect(effectiveRunDefault({ mode: 'chat', picked: true }, 'room')).toBe('chat')
    expect(effectiveRunDefault({ mode: 'room', picked: true }, 'chat')).toBe('room')
    // A saved value nobody picked follows the built-in default.
    expect(effectiveRunDefault({ mode: 'chat', picked: false }, 'room')).toBe('room')
  })

  it('reads a saved default', () => {
    expect(parseRunDefault({ mode: 'room', picked: true })).toEqual({ mode: 'room', picked: true })
    expect(parseRunDefault({ mode: 'room' })).toEqual({ mode: 'room', picked: false })
    expect(parseRunDefault({ mode: 'other', picked: true })).toBeNull()
    expect(parseRunDefault(undefined)).toBeNull()
  })

  it('makes a room only of a new chat with no message and no choice yet', () => {
    const base = { mode: 'room' as const, hasRoomEntry: false, started: false, fresh: true }
    expect(shouldApplyRunDefault(base)).toBe(true)
    expect(shouldApplyRunDefault({ ...base, mode: 'chat' })).toBe(false)
    expect(shouldApplyRunDefault({ ...base, hasRoomEntry: true })).toBe(false)
    expect(shouldApplyRunDefault({ ...base, started: true })).toBe(false)
    expect(shouldApplyRunDefault({ ...base, fresh: false })).toBe(false)
  })

  it('counts a chat tab as new only when it was made in this run of the window', () => {
    expect(isFreshChatTab(2_000, 1_000)).toBe(true)
    expect(isFreshChatTab(500, 1_000)).toBe(false)
    expect(isFreshChatTab(null, 1_000)).toBe(false)
  })
})
