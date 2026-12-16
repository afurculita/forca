import { describe, expect, it } from 'vitest'
import { EMPTY_ROOM_HISTORY, stepRoomHistory, visitRoomView } from './room-history-model'

const visit = (...ids: string[]) => ids.reduce(visitRoomView, EMPTY_ROOM_HISTORY)
const all = () => true

describe('room history', () => {
  it('records views in order and ignores looking at the same one again', () => {
    expect(visit('a', 'b', 'b', 'c')).toEqual({ ids: ['a', 'b', 'c'], at: 2 })
  })

  it('goes back and forward', () => {
    const back = stepRoomHistory(visit('a', 'b', 'c'), -1, all)
    expect(back?.tabId).toBe('b')
    const forward = back ? stepRoomHistory(back.history, 1, all) : null
    expect(forward?.tabId).toBe('c')
    expect(forward ? stepRoomHistory(forward.history, 1, all) : 'none').toBeNull()
  })

  it('skips closed views', () => {
    const back = stepRoomHistory(visit('a', 'b', 'c'), -1, (id) => id !== 'b')
    expect(back).toEqual({ history: { ids: ['a', 'b', 'c'], at: 0 }, tabId: 'a' })
  })

  it('drops the views ahead when a new one is looked at after going back', () => {
    const back = stepRoomHistory(visit('a', 'b', 'c'), -1, all)
    expect(back && visitRoomView(back.history, 'd')).toEqual({ ids: ['a', 'b', 'd'], at: 2 })
  })

  it('remembers at most 50 views', () => {
    const many = visit(...Array.from({ length: 60 }, (_, i) => `t${i}`))
    expect(many.ids).toHaveLength(50)
    expect(many.ids[0]).toBe('t10')
    expect(many.at).toBe(49)
  })
})
