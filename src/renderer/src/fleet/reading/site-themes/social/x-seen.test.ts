import { describe, expect, it } from 'vitest'
import { newerPostId, nextXSeen, parseXSeen, type XSeenState } from './x-seen'

const EMPTY: XSeenState = { seen: null, latest: null, visit: '' }

describe('X caught-up store', () => {
  it('compares post ids by length, then as text, never as a Number', () => {
    expect(newerPostId('1870000000000000001', '1870000000000000000')).toBe(true)
    expect(Number('1870000000000000001') === Number('1870000000000000000')).toBe(true)
    expect(newerPostId('1000000000000000000', '999999999999999999')).toBe(true)
    expect(newerPostId('999999999999999999', '1000000000000000000')).toBe(false)
    expect(newerPostId('5', '5')).toBe(false)
  })

  it('keeps the mark steady during a visit and moves it only when the next one begins', () => {
    let state = nextXSeen(EMPTY, { type: 'visit', visit: 'a' })
    expect(state).toEqual({ seen: null, latest: null, visit: 'a' })
    state = nextXSeen(state, { type: 'seen', id: '120', at: 100 })
    state = nextXSeen(state, { type: 'seen', id: '130', at: 200 })
    // Still visit a: the mark the page shows does not move.
    expect(state.seen).toBeNull()
    expect(state.latest).toEqual({ id: '130', at: 200 })
    // The same visit again changes nothing.
    expect(nextXSeen(state, { type: 'visit', visit: 'a' })).toBe(state)

    state = nextXSeen(state, { type: 'visit', visit: 'b' })
    expect(state.seen).toEqual({ id: '130', at: 200 })
    state = nextXSeen(state, { type: 'seen', id: '150', at: 300 })
    expect(state.seen).toEqual({ id: '130', at: 200 })
    expect(state.latest).toEqual({ id: '150', at: 300 })
  })

  it('keeps the newest post when an older one is reported, with the later time', () => {
    const state = { ...EMPTY, latest: { id: '150', at: 300 } }
    expect(nextXSeen(state, { type: 'seen', id: '99', at: 400 }).latest).toEqual({
      id: '150',
      at: 400
    })
    expect(nextXSeen(state, { type: 'seen', id: '99', at: 200 })).toBe(state)
  })

  it('a visit with nothing reported keeps the old mark', () => {
    const state = { seen: { id: '1', at: 1 }, latest: null, visit: 'a' }
    expect(nextXSeen(state, { type: 'visit', visit: 'b' }).seen).toEqual({ id: '1', at: 1 })
  })

  it('reads only well-formed stored values', () => {
    expect(parseXSeen(null)).toEqual(EMPTY)
    expect(
      parseXSeen({ seen: { id: '12', at: 5 }, latest: { id: 12, at: 5 }, visit: 'Bad Visit!' })
    ).toEqual({ seen: { id: '12', at: 5 }, latest: null, visit: '' })
  })
})
