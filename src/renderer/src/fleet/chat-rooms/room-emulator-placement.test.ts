import { describe, expect, it } from 'vitest'
import { pickRoomEmulatorPane } from './room-emulator-placement'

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
