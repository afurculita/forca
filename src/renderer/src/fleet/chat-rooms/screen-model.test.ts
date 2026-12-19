import { describe, expect, it } from 'vitest'
import {
  CHAT_START_WINDOW_MS,
  chatStarted,
  focusBackOnScreen,
  followRoomChat,
  freshlyVisitedTab,
  isPaneOnScreen,
  needsWatchWithoutRoom,
  OWN_SCREEN,
  parseScreen,
  screenAfterArrange,
  screenAfterVisit,
  screenDrawing,
  screenFromFocus,
  screenWithNewPanes,
  type Screen,
  type ScreenPanes
} from './screen-model'

// The room: chat pane L, right side R with its bottom pane B. The person's panes: term and page.
const panes: ScreenPanes = {
  roomChat: 'tab:a',
  roomPanes: ['L', 'R', 'B'],
  allPanes: ['term', 'L', 'R', 'B', 'page']
}
const roomA: Screen = { kind: 'room', chat: 'tab:a' }
const beside: Screen = { kind: 'split', id: 's1' }
// The split on screen: the room's card, and the own terminal's pane.
const splitPanes: ScreenPanes = {
  ...panes,
  roomRegion: ['L', 'R', 'B'],
  split: { roomPanes: ['L', 'R', 'B'], tabs: [{ tabId: 't-term', groupId: 'term' }] }
}

describe('what the screen shows', () => {
  it('draws the room alone, the own panes alone, or everything', () => {
    expect(screenDrawing(roomA, panes)).toBe('room')
    expect(screenDrawing(OWN_SCREEN, panes)).toBe('own')
    expect(screenDrawing(beside, panes)).toBe('split')
    // No room in the room's left pane: nothing to hide.
    expect(screenDrawing(roomA, { ...panes, roomChat: null })).toBe('all')
    // Nothing of the person's own: the room stays.
    expect(screenDrawing(OWN_SCREEN, { ...panes, allPanes: ['L', 'R', 'B'] })).toBe('room')
  })

  it('knows which panes are on screen', () => {
    expect(isPaneOnScreen(roomA, panes, 'B')).toBe(true)
    expect(isPaneOnScreen(roomA, panes, 'term')).toBe(false)
    expect(isPaneOnScreen(OWN_SCREEN, panes, 'L')).toBe(false)
    expect(isPaneOnScreen(OWN_SCREEN, panes, 'page')).toBe(true)
    expect(isPaneOnScreen(beside, panes, 'term')).toBe(true)
    // A split draws its cards only.
    expect(isPaneOnScreen(beside, splitPanes, 'term')).toBe(true)
    expect(isPaneOnScreen(beside, splitPanes, 'B')).toBe(true)
    expect(isPaneOnScreen(beside, splitPanes, 'page')).toBe(false)
  })

  it('counts a pane split off the room inside its split as on screen with the room', () => {
    // `side` sits inside the room's split, so the filled room draws it too; focus stays there.
    const withSide: ScreenPanes = { ...panes, roomRegion: ['side', 'L', 'R', 'B'] }
    expect(isPaneOnScreen(roomA, withSide, 'side')).toBe(true)
    expect(isPaneOnScreen(roomA, withSide, 'term')).toBe(false)
    expect(isPaneOnScreen(OWN_SCREEN, withSide, 'side')).toBe(true)
  })
})

describe('going somewhere on purpose', () => {
  it('keeps the screen while the pane is on it, the bottom pane too', () => {
    expect(screenAfterVisit(roomA, panes, 'L')).toBe(roomA)
    expect(screenAfterVisit(roomA, panes, 'R')).toBe(roomA)
    expect(screenAfterVisit(roomA, panes, 'B')).toBe(roomA)
    expect(screenAfterVisit(OWN_SCREEN, panes, 'page')).toBe(OWN_SCREEN)
  })

  it('shows an own thing alone, never the room or other own panes beside it', () => {
    expect(screenAfterVisit(roomA, panes, 'term')).toEqual({ kind: 'own', shown: ['term'] })
  })

  it('moves from one own thing shown alone to another, and keeps the pane on screen', () => {
    const term: Screen = { kind: 'own', shown: ['term'] }
    expect(screenAfterVisit(term, panes, 'term')).toBe(term)
    expect(screenAfterVisit(term, panes, 'page')).toEqual({ kind: 'own', shown: ['page'] })
    expect(screenAfterVisit(term, panes, 'L')).toEqual(roomA)
  })

  it('shows a chat the person just started alone (FOR-463)', () => {
    // In the room's panes: the chat there is the room. Elsewhere: its pane alone, even on screen.
    expect(screenAfterVisit(OWN_SCREEN, panes, 'L', 'new', { alone: true })).toEqual(roomA)
    expect(screenAfterVisit(OWN_SCREEN, panes, 'page', 'new', { alone: true })).toEqual({
      kind: 'own',
      shown: ['page']
    })
  })

  it('brings the room back for its chat or one of its tabs', () => {
    expect(screenAfterVisit(OWN_SCREEN, panes, 'L')).toEqual(roomA)
    expect(screenAfterVisit(OWN_SCREEN, panes, 'B')).toEqual(roomA)
  })

  it('keeps a split on screen for any of its parts', () => {
    expect(screenAfterVisit(beside, splitPanes, 'term', 't-term')).toBe(beside)
    expect(screenAfterVisit(beside, splitPanes, 'L', 'chat')).toBe(beside)
    expect(screenAfterVisit(beside, splitPanes, 'B', 'room-tab')).toBe(beside)
  })

  it("leaves a split for a thing that is not a part, even in a part's pane (FOR-462)", () => {
    // db shell shares its pane with the part Staging site: it shows alone, not beside the parts.
    expect(screenAfterVisit(beside, splitPanes, 'term', 't-other')).toEqual({
      kind: 'own',
      shown: ['term']
    })
    expect(screenAfterVisit(beside, splitPanes, 'page', 't-page')).toEqual({
      kind: 'own',
      shown: ['page']
    })
  })

  it('shows a part of a saved split alone when that split is not on screen', () => {
    // The split's own panes are not drawn together: only its row on the shelf brings it back.
    expect(screenAfterVisit(roomA, splitPanes, 'term', 't-term')).toEqual({
      kind: 'own',
      shown: ['term']
    })
  })
})

describe('own things shown alone', () => {
  const term: Screen = { kind: 'own', shown: ['term'] }

  it('draws only the named own pane', () => {
    expect(screenDrawing(term, panes)).toBe('own')
    expect(isPaneOnScreen(term, panes, 'term')).toBe(true)
    expect(isPaneOnScreen(term, panes, 'page')).toBe(false)
    expect(isPaneOnScreen(term, panes, 'L')).toBe(false)
    // With no room in the left pane, still only that pane (not everything).
    expect(screenDrawing(term, { ...panes, roomChat: null, roomPanes: [] })).toBe('own')
    expect(isPaneOnScreen(term, { ...panes, roomChat: null, roomPanes: [] }, 'page')).toBe(false)
  })

  it('keeps a workspace with no room watched, so the next click still counts', () => {
    expect(needsWatchWithoutRoom(term)).toBe(true)
    expect(needsWatchWithoutRoom(beside)).toBe(true)
    expect(needsWatchWithoutRoom(OWN_SCREEN)).toBe(false)
    expect(needsWatchWithoutRoom(roomA)).toBe(false)
    expect(needsWatchWithoutRoom(undefined)).toBe(false)
  })

  it('falls back to every own pane once the named pane is gone', () => {
    const gone: Screen = { kind: 'own', shown: ['closed'] }
    expect(isPaneOnScreen(gone, panes, 'page')).toBe(true)
    expect(isPaneOnScreen(gone, panes, 'term')).toBe(true)
    expect(isPaneOnScreen(gone, panes, 'L')).toBe(false)
  })

  it('takes in an own pane split off later, but not new room panes or a first load', () => {
    const grown = { ...panes, allPanes: [...panes.allPanes, 'term2'] }
    const before = panes.allPanes
    expect(screenWithNewPanes(term, grown, before)).toEqual({
      kind: 'own',
      shown: ['term', 'term2']
    })
    const roomGrown = { ...grown, roomPanes: [...panes.roomPanes, 'term2'] }
    expect(screenWithNewPanes(term, roomGrown, before)).toBe(term)
    expect(screenWithNewPanes(term, grown, undefined)).toBe(term)
    expect(screenWithNewPanes(OWN_SCREEN, grown, before)).toBe(OWN_SCREEN)
    expect(screenWithNewPanes(roomA, grown, before)).toBe(roomA)
  })
})

describe('focus that moves by itself', () => {
  it('goes back to the pane before when it lands out of sight', () => {
    expect(focusBackOnScreen(roomA, panes, 'term', 'R')).toBe('R')
    expect(focusBackOnScreen(OWN_SCREEN, panes, 'L', 'page')).toBe('page')
  })

  it('takes the first pane on screen when the one before is gone or hidden', () => {
    expect(focusBackOnScreen(roomA, panes, 'term', 'gone')).toBe('L')
    expect(focusBackOnScreen(OWN_SCREEN, panes, 'L', 'R')).toBe('term')
  })

  it('leaves focus on a pane on screen alone', () => {
    expect(focusBackOnScreen(roomA, panes, 'B', 'L')).toBeNull()
    expect(focusBackOnScreen(beside, splitPanes, 'term', 'L')).toBeNull()
    expect(focusBackOnScreen(beside, splitPanes, 'page', 'term')).toBe('term')
  })
})

describe('a room laid out', () => {
  it('comes on screen when the person asked', () => {
    expect(screenAfterArrange(OWN_SCREEN, 'tab:b', { show: true, wasOnScreen: false })).toEqual({
      kind: 'room',
      chat: 'tab:b'
    })
  })

  it('stays out of sight when an agent laid it out, unless the person was looking at its chat', () => {
    expect(screenAfterArrange(OWN_SCREEN, 'tab:b', { show: false, wasOnScreen: false })).toBe(
      OWN_SCREEN
    )
    expect(screenAfterArrange(OWN_SCREEN, 'tab:b', { show: false, wasOnScreen: true })).toEqual({
      kind: 'room',
      chat: 'tab:b'
    })
    expect(screenAfterArrange(roomA, 'tab:a', { show: false, wasOnScreen: true })).toBe(roomA)
  })

  it('keeps a split it is a part of, and a split an agent laid a room out under', () => {
    const opts = { show: true, wasOnScreen: true, inSplit: true }
    expect(screenAfterArrange(beside, 'tab:a', opts)).toBe(beside)
    expect(screenAfterArrange(beside, 'tab:b', { show: false, wasOnScreen: false })).toBe(beside)
  })

  it('leaves a split for a room that is not a part of it', () => {
    expect(screenAfterArrange(beside, 'tab:b', { show: true, wasOnScreen: false })).toEqual({
      kind: 'room',
      chat: 'tab:b'
    })
  })
})

describe('other changes', () => {
  it('starts from the side the focus is on', () => {
    expect(screenFromFocus(panes, 'R')).toEqual(roomA)
    expect(screenFromFocus(panes, 'term')).toEqual(OWN_SCREEN)
    expect(screenFromFocus({ ...panes, roomChat: null }, 'L')).toEqual(OWN_SCREEN)
  })

  it('follows the room chat that comes up in the left pane', () => {
    expect(followRoomChat(roomA, { ...panes, roomChat: 'tab:b' })).toEqual({
      kind: 'room',
      chat: 'tab:b'
    })
    expect(followRoomChat(roomA, panes)).toBe(roomA)
    expect(followRoomChat(OWN_SCREEN, panes)).toBe(OWN_SCREEN)
  })
})

describe('the tab the person just went to', () => {
  const before = [
    { id: 't1', groupId: 'term', lastFocusedAt: 10 },
    { id: 't2', groupId: 'L', lastFocusedAt: 20 }
  ]

  it('is the tab whose focus time changed', () => {
    const now = [before[0], { ...before[1], lastFocusedAt: 30 }]
    expect(freshlyVisitedTab(before, now)?.id).toBe('t2')
  })

  it('is a new tab opened with focus', () => {
    const now = [...before, { id: 't3', groupId: 'page', lastFocusedAt: 40 }]
    expect(freshlyVisitedTab(before, now)?.id).toBe('t3')
  })

  it('is nothing when focus moved by code, or on the first load', () => {
    expect(freshlyVisitedTab(before, [...before])).toBeNull()
    expect(freshlyVisitedTab(before, [...before, { id: 't3', groupId: 'page' }])).toBeNull()
    expect(freshlyVisitedTab([], before)).toBeNull()
    expect(freshlyVisitedTab(undefined, before)).toBeNull()
  })
})

describe('a chat the person just started', () => {
  const before = [{ id: 't1', groupId: 'term', lastFocusedAt: 10, contentType: 'terminal' }]
  const chat = { id: 'c1', groupId: 'term', contentType: 'agent-session' }

  it('is a new chat tab opened with focus', () => {
    const now = [...before, { ...chat, lastFocusedAt: 20 }]
    expect(chatStarted(new Map(), before, now, 100)).toBe('c1')
  })

  it('is a chat added without focus and focused a moment later', () => {
    const pending = new Map<string, number>()
    const added = [...before, chat]
    expect(chatStarted(pending, before, added, 100)).toBeNull()
    expect(chatStarted(pending, added, [before[0], { ...chat, lastFocusedAt: 20 }], 107)).toBe('c1')
    expect(pending.size).toBe(0)
  })

  it('is nothing when focus comes late: a chat an agent added, opened later', () => {
    const pending = new Map<string, number>()
    const added = [...before, chat]
    chatStarted(pending, before, added, 100)
    const later = 100 + CHAT_START_WINDOW_MS + 1
    expect(
      chatStarted(pending, added, [before[0], { ...chat, lastFocusedAt: 20 }], later)
    ).toBeNull()
  })

  it('is nothing for another kind, an old chat visited, or the first load', () => {
    const page = { id: 'p1', groupId: 'term', lastFocusedAt: 20, contentType: 'browser' }
    expect(chatStarted(new Map(), before, [...before, page], 100)).toBeNull()
    const old = { ...chat, lastFocusedAt: 5 }
    const visited = [before[0], { ...old, lastFocusedAt: 30 }]
    expect(chatStarted(new Map(), [...before, old], visited, 100)).toBeNull()
    expect(chatStarted(new Map(), undefined, [{ ...chat, lastFocusedAt: 20 }], 100)).toBeNull()
  })
})

describe('a saved screen', () => {
  it('reads back what was saved, and nothing else', () => {
    expect(parseScreen(OWN_SCREEN)).toEqual(OWN_SCREEN)
    expect(parseScreen({ kind: 'own', shown: ['term', 7, ''] })).toEqual({
      kind: 'own',
      shown: ['term']
    })
    expect(parseScreen({ kind: 'own', shown: [] })).toEqual(OWN_SCREEN)
    expect(parseScreen(roomA)).toEqual(roomA)
    expect(parseScreen(beside)).toEqual(beside)
    expect(parseScreen({ kind: 'room', chat: 'nope' })).toBeNull()
    expect(parseScreen({ kind: 'split', id: '' })).toBeNull()
    // The old "room beside your other panes" comes back as the room.
    expect(parseScreen({ kind: 'split', parts: [roomA, OWN_SCREEN] })).toEqual(roomA)
    expect(parseScreen({ kind: 'split', parts: [OWN_SCREEN] })).toBeNull()
    expect(parseScreen('own')).toBeNull()
  })
})
