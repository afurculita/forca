import { describe, expect, it } from 'vitest'
import { offersMoveHere, pickRoomEmulatorPane } from './room-emulator-placement'
import type { ChatKey } from './tab-owner-model'

const room = { rightPanes: ['right', 'right-2'], left: 'left', right: 'right' }

describe('pickRoomEmulatorPane', () => {
  it('opens in the right-side part it was asked from', () => {
    expect(pickRoomEmulatorPane({ ...room, from: 'right-2', focused: 'left' })).toBe('right-2')
  })

  it('asked from the chat pane, opens in the focused right-side part', () => {
    expect(pickRoomEmulatorPane({ ...room, from: 'left', focused: 'right-2' })).toBe('right-2')
  })

  it('asked from the chat pane with no right-side part focused, opens in the main right pane', () => {
    expect(pickRoomEmulatorPane({ ...room, from: 'left', focused: 'left' })).toBe('right')
    expect(pickRoomEmulatorPane({ ...room, from: 'left', focused: null })).toBe('right')
  })

  it('asked from a pane outside the room, keeps the usual placement', () => {
    expect(pickRoomEmulatorPane({ ...room, from: 'outside', focused: 'right' })).toBeNull()
  })
})

describe('offersMoveHere', () => {
  const a: ChatKey = 'session:a'
  const b: ChatKey = 'session:b'
  const base = { owner: null, shared: false, asked: null }

  it('lives in this room: nothing to move', () => {
    expect(offersMoveHere({ ...base, owner: a, asked: a })).toBe(false)
  })

  it('lives in another room, or outside any room: offers to move it here', () => {
    expect(offersMoveHere({ ...base, owner: a, asked: b })).toBe(true)
    expect(offersMoveHere({ ...base, asked: b })).toBe(true)
  })

  it('shared with all rooms, or asked from outside a room: no offer', () => {
    expect(offersMoveHere({ ...base, owner: a, shared: true, asked: b })).toBe(false)
    expect(offersMoveHere({ ...base, owner: a })).toBe(false)
  })
})
