import { describe, expect, it } from 'vitest'
import { arrangeNow, roomClaim } from './agent-drive-room-model'

describe('roomClaim', () => {
  const base = {
    shared: false,
    chat: 'session:a' as const,
    roomOn: true,
    pageWorktreeId: 'w1',
    chatWorktreeId: 'w1'
  }

  it('leaves a page shared with every room where it is', () => {
    expect(roomClaim({ ...base, owner: null, shared: true })).toBe('none')
  })

  it('pulls a page with no owner, or another owner, into the chat room', () => {
    expect(roomClaim({ ...base, owner: null })).toBe('join')
    expect(roomClaim({ ...base, owner: { chat: 'session:b', by: 'agent', at: 1 } })).toBe('join')
    expect(roomClaim({ ...base, owner: { chat: 'tab:t1', by: 'user', at: 1 } })).toBe('join')
  })

  it('leaves a page the chat already owns in its room', () => {
    expect(roomClaim({ ...base, owner: { chat: 'session:a', by: 'agent', at: 1 } })).toBe('none')
  })

  it('makes a plain chat a room when its agent drives a page it owns', () => {
    const owner = { chat: 'session:a' as const, by: 'agent' as const, at: 1 }
    expect(roomClaim({ ...base, owner, roomOn: false })).toBe('join')
  })

  it('leaves a page in another workspace, or when the chat is not open', () => {
    expect(roomClaim({ ...base, owner: null, chatWorktreeId: 'w2' })).toBe('none')
    expect(roomClaim({ ...base, owner: null, chatWorktreeId: null })).toBe('none')
  })
})

describe('arrangeNow', () => {
  it('lays the room out only when the person would see the change', () => {
    expect(arrangeNow({ pageOnScreen: true, chatOnScreen: false })).toBe(true)
    expect(arrangeNow({ pageOnScreen: false, chatOnScreen: true })).toBe(true)
    expect(arrangeNow({ pageOnScreen: false, chatOnScreen: false })).toBe(false)
  })
})
