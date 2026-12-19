import { describe, expect, it } from 'vitest'
import {
  focusBackOnScreen,
  followRoomChat,
  freshlyVisitedTab,
  isPaneOnScreen,
  OWN_SCREEN,
  parseScreen,
  screenAfterArrange,
  screenAfterVisit,
  screenDrawing,
  screenFromFocus,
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

  it('shows the own panes alone for an own tab, never the room beside them', () => {
    expect(screenAfterVisit(roomA, panes, 'term')).toEqual(OWN_SCREEN)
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

  it("leaves a split for a thing that is not a part, even in a part's pane", () => {
    // Another tab in the own terminal's pane is not a part: the own panes show.
    expect(screenAfterVisit(beside, splitPanes, 'term', 't-other')).toEqual(OWN_SCREEN)
    expect(screenAfterVisit(beside, splitPanes, 'page', 't-page')).toEqual(OWN_SCREEN)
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

describe('a saved screen', () => {
  it('reads back what was saved, and nothing else', () => {
    expect(parseScreen(OWN_SCREEN)).toEqual(OWN_SCREEN)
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
