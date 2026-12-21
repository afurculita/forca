import { describe, expect, it } from 'vitest'
import { emulatorHome, pickRoomEmulatorPane } from './room-emulator-placement'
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

describe('emulatorHome', () => {
  const a: ChatKey = 'session:a'
  const b: ChatKey = 'session:b'
  const base = { owner: null, ownerIsRoom: false, shared: false, asked: null }

  it('lives in this room: shown here, nothing to move', () => {
    const input = { ...base, owner: a, ownerIsRoom: true, asked: a }
    expect(emulatorHome(input)).toEqual({ home: a, offerMove: false })
  })

  it('lives in another room: shown there, never taken, with an offer to move it here', () => {
    const input = { ...base, owner: a, ownerIsRoom: true, asked: b }
    expect(emulatorHome(input)).toEqual({ home: a, offerMove: true })
  })

  it('lives outside any room: shown where it is, with an offer to move it here', () => {
    expect(emulatorHome({ ...base, asked: b })).toEqual({ home: null, offerMove: true })
  })

  it('shared with all rooms: shown in the room that asked', () => {
    const input = { ...base, owner: a, shared: true, asked: b }
    expect(emulatorHome(input)).toEqual({ home: b, offerMove: false })
  })

  it('asked from outside a room: shown in its room, no offer', () => {
    const input = { ...base, owner: a, ownerIsRoom: true }
    expect(emulatorHome(input)).toEqual({ home: a, offerMove: false })
  })
})
