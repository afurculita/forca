import { describe, expect, it } from 'vitest'
import {
  MINI_BAR_HEIGHT,
  barBoundsAlone,
  barBoundsNextTo,
  parseMiniPlayerCommand,
  parseMiniPlayerState,
  pickVideoWindow,
  pillBounds
} from './mini-player'

const area = { x: 0, y: 25, width: 1440, height: 875 }

describe('barBoundsNextTo', () => {
  it('sits right under the video window, as wide as it', () => {
    const bar = barBoundsNextTo({ x: 900, y: 500, width: 480, height: 270 }, area)
    expect(bar).toEqual({ x: 900, y: 776, width: 480, height: MINI_BAR_HEIGHT })
  })

  it('goes above when the screen has no room below', () => {
    const bar = barBoundsNextTo({ x: 900, y: 620, width: 480, height: 270 }, area)
    expect(bar.y).toBe(620 - 6 - MINI_BAR_HEIGHT)
  })

  it('keeps a minimum width, centred, and stays inside the screen', () => {
    const small = barBoundsNextTo({ x: 1300, y: 100, width: 200, height: 112 }, area)
    expect(small.width).toBe(380)
    expect(small.x + small.width).toBeLessThanOrEqual(1440)
  })
})

describe('other places', () => {
  it('puts the bar alone in the bottom right and the pill top centre', () => {
    expect(barBoundsAlone(area)).toEqual({ x: 1044, y: 792, width: 380, height: MINI_BAR_HEIGHT })
    expect(pillBounds(area)).toEqual({ x: 530, y: 33, width: 380, height: 52 })
  })
})

describe('pickVideoWindow', () => {
  it('takes the biggest floating window that is not the mini player', () => {
    const video = { x: 1, y: 2, width: 480, height: 270 }
    const windows = [
      { id: 7, layer: 3, bounds: { x: 0, y: 0, width: 640, height: 92 } },
      { id: 8, layer: 3, bounds: video },
      { id: 9, layer: 0, bounds: { x: 0, y: 0, width: 1440, height: 900 } },
      { id: 10, layer: 3, bounds: { x: 0, y: 0, width: 40, height: 20 } }
    ]
    expect(pickVideoWindow(windows, [7])).toEqual(video)
    expect(pickVideoWindow(windows.slice(2), [])).toBeNull()
  })
})

describe('parseMiniPlayerCommand', () => {
  it('keeps known commands and clamps numbers', () => {
    expect(parseMiniPlayerCommand({ type: 'toggle' })).toEqual({ type: 'toggle' })
    expect(parseMiniPlayerCommand({ type: 'rate', rate: 99 })).toEqual({ type: 'rate', rate: 4 })
    expect(parseMiniPlayerCommand({ type: 'volume', volume: -1 })).toEqual({
      type: 'volume',
      volume: 0
    })
    expect(parseMiniPlayerCommand({ type: 'quality', level: 'hd1080' })).toEqual({
      type: 'quality',
      level: 'hd1080'
    })
  })

  it('drops unknown or broken commands', () => {
    expect(parseMiniPlayerCommand({ type: 'eval' })).toBeNull()
    expect(parseMiniPlayerCommand({ type: 'seekTo', time: 'soon' })).toBeNull()
    expect(parseMiniPlayerCommand({ type: 'quality', level: "x'); alert(1)" })).toBeNull()
    expect(parseMiniPlayerCommand({ type: 'loop' })).toBeNull()
    expect(parseMiniPlayerCommand(null)).toBeNull()
  })
})

describe('parseMiniPlayerState', () => {
  it('needs a mode and a page, and fills the rest safely', () => {
    expect(parseMiniPlayerState({ mode: 'video' })).toBeNull()
    const state = parseMiniPlayerState({
      mode: 'audio',
      pageId: 'p1',
      title: 'Song',
      time: -3,
      duration: Infinity,
      chapters: [{ start: 0, title: 'Intro' }, { start: 'x' }],
      captions: 'yes'
    })
    expect(state).toMatchObject({
      mode: 'audio',
      pageId: 'p1',
      title: 'Song',
      time: 0,
      duration: null,
      chapters: [{ start: 0, title: 'Intro' }],
      captions: null,
      alwaysOnTop: true
    })
  })
})
