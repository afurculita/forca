import { describe, expect, it } from 'vitest'
import {
  besideResult,
  joinBlock,
  liveParts,
  parseOutsideSplit,
  partForRow,
  placeSplitParts,
  screenAfterUnsplit,
  splitRoom,
  splitTabIds,
  type OutsideSplit,
  type SplitPart
} from './outside-split-model'

const site: SplitPart = { kind: 'tab', tabId: 'site' }
const db: SplitPart = { kind: 'tab', tabId: 'db' }
const notes: SplitPart = { kind: 'tab', tabId: 'notes' }
const logs: SplitPart = { kind: 'tab', tabId: 'logs' }
const roomA: SplitPart = { kind: 'room', chat: 'session:a' }
const roomB: SplitPart = { kind: 'room', chat: 'session:b' }
const split = (...parts: SplitPart[]): OutsideSplit => ({ id: 's1', direction: 'row', parts })

describe('what a row adds', () => {
  it('adds the whole room for a room row or a chat, else the thing itself', () => {
    expect(partForRow('page', 'session:a')).toEqual(roomA)
    expect(partForRow('site', null)).toEqual(site)
  })
})

describe('"Beside"', () => {
  it('makes a new split of what is on screen and the thing', () => {
    expect(besideResult(roomA, site, null)).toEqual({
      kind: 'new',
      direction: 'row',
      parts: [roomA, site]
    })
  })

  it('puts it first for the left and top edges, one above the other for top and bottom', () => {
    expect(besideResult(site, db, 'left')).toEqual({
      kind: 'new',
      direction: 'row',
      parts: [db, site]
    })
    expect(besideResult(site, db, 'bottom')).toEqual({
      kind: 'new',
      direction: 'column',
      parts: [site, db]
    })
    expect(besideResult(site, db, 'top')).toMatchObject({ direction: 'column', parts: [db, site] })
  })

  it('grows the split on screen', () => {
    expect(besideResult(split(roomA, site), db, null)).toEqual({
      kind: 'grow',
      id: 's1',
      parts: [roomA, site, db]
    })
  })

  it('stops at four parts', () => {
    expect(besideResult(split(roomA, site, db, notes), logs, null)).toEqual({
      kind: 'block',
      reason: 'full'
    })
    expect(joinBlock([site, db, notes], logs)).toBeNull()
  })

  it('holds one room: another room is blocked', () => {
    expect(besideResult(roomA, roomB, 'right')).toEqual({ kind: 'block', reason: 'room' })
    expect(besideResult(split(roomA, site), roomB, null)).toEqual({ kind: 'block', reason: 'room' })
  })

  it('keeps a part that is there already, and just shows a thing beside itself', () => {
    expect(besideResult(split(roomA, site), site, null)).toEqual({
      kind: 'grow',
      id: 's1',
      parts: [roomA, site]
    })
    expect(besideResult(split(site, db, notes, logs), site, null)).toMatchObject({
      kind: 'grow'
    })
    expect(besideResult(site, site, null)).toEqual({ kind: 'show' })
    expect(besideResult(null, site, null)).toEqual({ kind: 'show' })
  })
})

describe('a split on screen', () => {
  const groups: Record<string, string> = { site: 'P1', db: 'P2', notes: 'P1', stray: 'R' }
  const place = (s: OutsideSplit, roomChat: 'session:a' | null) =>
    placeSplitParts({
      split: s,
      roomChat,
      roomPanes: roomChat ? ['L', 'R'] : [],
      groupOfTab: (id) => groups[id]
    })

  it('draws the room in the room panes, and each own thing in its pane', () => {
    expect(place(split(roomA, site, db), 'session:a')).toEqual([
      roomA,
      { kind: 'tab', tabId: 'site', groupId: 'P1' },
      { kind: 'tab', tabId: 'db', groupId: 'P2' }
    ])
  })

  it('leaves out a room not in the room panes, a gone tab, and a pane drawn already', () => {
    expect(place(split(roomA, site), null)).toEqual([{ kind: 'tab', tabId: 'site', groupId: 'P1' }])
    expect(place(split(site, notes, logs), null)).toEqual([
      { kind: 'tab', tabId: 'site', groupId: 'P1' }
    ])
    // A tab sitting in a room pane is not drawn as its own card.
    expect(place(split(roomA, { kind: 'tab', tabId: 'stray' }), 'session:a')).toEqual([roomA])
  })

  it('names its room and its own things', () => {
    expect(splitRoom(split(site, roomA))).toBe('session:a')
    expect(splitRoom(split(site, db))).toBeNull()
    expect(splitTabIds(split(site, roomA, db))).toEqual(['site', 'db'])
    expect(liveParts(split(site, roomA, db), (part) => part.kind === 'room')).toEqual([roomA])
  })
})

describe('unsplit', () => {
  it('shows the room when the cursor is in it, else the own things', () => {
    expect(screenAfterUnsplit(split(roomA, site), true)).toEqual({
      kind: 'room',
      chat: 'session:a'
    })
    expect(screenAfterUnsplit(split(roomA, site), false)).toEqual({ kind: 'own' })
    expect(screenAfterUnsplit(split(site, db), true)).toEqual({ kind: 'own' })
  })
})

describe('a saved split', () => {
  it('reads back what was saved, and nothing else', () => {
    const saved = { id: 's1', direction: 'column', parts: [roomA, site] }
    expect(parseOutsideSplit(saved)).toEqual(saved)
    expect(parseOutsideSplit({ id: 's1', parts: [roomA, site] })).toMatchObject({
      direction: 'row'
    })
    expect(parseOutsideSplit({ id: 's1', parts: [site] })).toBeNull()
    expect(parseOutsideSplit({ id: 's1', parts: [site, db, notes, logs, roomA] })).toBeNull()
    expect(parseOutsideSplit({ parts: [site, db] })).toBeNull()
    expect(parseOutsideSplit({ id: 's1', parts: [site, { kind: 'room', chat: 'x' }, db] })).toEqual(
      { id: 's1', direction: 'row', parts: [site, db] }
    )
  })
})
