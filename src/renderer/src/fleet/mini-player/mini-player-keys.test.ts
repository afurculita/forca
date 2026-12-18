import { describe, expect, it } from 'vitest'
import { parseMiniPlayerState } from '../../../../shared/fleet/mini-player/mini-player'
import { miniKeyCommand, stepRate } from './mini-player-keys'

const state = parseMiniPlayerState({
  mode: 'video',
  pageId: 'p1',
  time: 10,
  duration: 60,
  rate: 1,
  volume: 0.5,
  captions: false,
  hasNext: true
})!
const key = (value: string) => ({ key: value, metaKey: false, ctrlKey: false, altKey: false })

describe('miniKeyCommand', () => {
  it('maps the player keys', () => {
    expect(miniKeyCommand(key(' '), state)).toEqual({ type: 'toggle' })
    expect(miniKeyCommand(key('ArrowLeft'), state)).toEqual({ type: 'seekBy', seconds: -5 })
    expect(miniKeyCommand(key('ArrowUp'), state)).toEqual({ type: 'volume', volume: 0.6 })
    expect(miniKeyCommand(key('>'), state)).toEqual({ type: 'rate', rate: 1.25 })
    expect(miniKeyCommand(key('<'), state)).toEqual({ type: 'rate', rate: 0.75 })
    expect(miniKeyCommand(key('c'), state)).toEqual({ type: 'captions' })
    expect(miniKeyCommand(key('m'), state)).toEqual({ type: 'mute', muted: true })
    expect(miniKeyCommand(key('N'), state)).toEqual({ type: 'next' })
  })

  it('leaves keys with ⌘, ⌃ or ⌥ alone, and skips what the page cannot do', () => {
    expect(miniKeyCommand({ ...key('m'), metaKey: true }, state)).toBeNull()
    expect(miniKeyCommand(key('c'), { ...state, captions: null })).toBeNull()
    expect(miniKeyCommand(key('n'), { ...state, hasNext: false })).toBeNull()
  })
})

describe('stepRate', () => {
  it('stops at the ends of the speed list', () => {
    expect(stepRate(2, 1)).toBe(2)
    expect(stepRate(0.5, -1)).toBe(0.5)
    expect(stepRate(1.1, -1)).toBe(1)
  })
})
