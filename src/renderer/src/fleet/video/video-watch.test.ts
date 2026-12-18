// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { VideoSegment } from '../../../../shared/fleet/video/video-segments'
import { toChannelSpeeds, toVideoSettings, withChannelSpeed } from './video-settings'
import {
  VIDEO_FOCUS_CSS,
  installVideoWatchInGuest,
  type VideoWatchConfig,
  type VideoWatchEvent
} from './video-watch-script'

type Watch = { events: VideoWatchEvent[]; letPlay: Record<string, true> }

const sponsor: VideoSegment = { id: 's1', category: 'sponsor', start: 30, end: 60 }

/** A page with YouTube's player API, playing `videoId`. */
function fakePlayer(videoId: string) {
  const player = Object.assign(document.createElement('div'), {
    time: 0,
    rate: 1,
    state: 1,
    seeks: [] as number[],
    playing: videoId,
    getCurrentTime: () => player.time,
    seekTo: (seconds: number) => {
      player.time = seconds
      player.seeks.push(seconds)
    },
    getPlayerState: () => player.state,
    getPlaybackRate: () => player.rate,
    setPlaybackRate: (rate: number) => {
      player.rate = rate
    },
    getVideoData: () => ({ video_id: player.playing })
  })
  player.id = 'movie_player'
  player.append(document.createElement('video'))
  document.body.append(player)
  return player
}

/** The player's video reports `type` (as it does about four times a second while playing). */
function playerEvent(type = 'timeupdate'): void {
  document.querySelector('#movie_player video')?.dispatchEvent(new Event(type))
}

const config = (over: Partial<VideoWatchConfig> = {}): VideoWatchConfig => ({
  videoId: 'vid0000001',
  skip: [sponsor],
  speed: null,
  focus: false,
  hideComments: false,
  hover: true,
  css: VIDEO_FOCUS_CSS,
  ...over
})

const watch = (): Watch => (window as unknown as { __forcaWatch: Watch }).__forcaWatch

describe('the in-page watching helper', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
    document.body.innerHTML = ''
    delete (window as unknown as { __forcaWatch?: Watch }).__forcaWatch
  })

  it('skips a sponsor while playing, once, and lets it play after Undo', () => {
    const player = fakePlayer('vid0000001')
    installVideoWatchInGuest(config())
    player.time = 31
    playerEvent()
    expect(player.seeks).toEqual([60])
    expect(watch().events.map((event) => event.kind)).toEqual(['skip'])
    watch().letPlay.s1 = true
    player.time = 31
    playerEvent()
    expect(player.seeks).toEqual([60])
  })

  it('runs no timer: it acts only when the player reports', () => {
    const player = fakePlayer('vid0000001')
    installVideoWatchInGuest(config())
    player.time = 31
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(5000)
    expect(player.seeks).toEqual([])
    playerEvent()
    expect(player.seeks).toEqual([60])
  })

  it('does not skip while paused or for another video', () => {
    const player = fakePlayer('vid0000001')
    installVideoWatchInGuest(config())
    player.state = 2
    player.time = 40
    playerEvent()
    player.state = 1
    player.playing = 'vid0000002'
    playerEvent()
    expect(player.seeks).toEqual([])
  })

  it("sets the channel's speed, then reports the person's own change", () => {
    const player = fakePlayer('vid0000001')
    installVideoWatchInGuest(config({ speed: 1.5 }))
    playerEvent()
    expect(player.rate).toBe(1.5)
    expect(watch().events).toEqual([])
    player.rate = 2
    playerEvent('ratechange')
    expect(watch().events).toEqual([{ kind: 'speed', videoId: 'vid0000001', speed: 2 }])
  })

  it('goes back to normal speed on a channel with none, only when Forca sped it up', () => {
    const player = fakePlayer('vid0000001')
    installVideoWatchInGuest(config({ speed: 1.5 }))
    playerEvent()
    player.playing = 'vid0000002'
    installVideoWatchInGuest(config({ videoId: 'vid0000002', speed: null }))
    playerEvent()
    expect(player.rate).toBe(1)
    expect(watch().events).toEqual([])
  })

  it('marks the page for Focus and hidden comments, and updates in place', () => {
    fakePlayer('vid0000001')
    installVideoWatchInGuest(config({ focus: true }))
    const html = document.documentElement
    expect(html.hasAttribute('data-forca-focus')).toBe(true)
    expect(html.hasAttribute('data-forca-no-comments')).toBe(false)
    installVideoWatchInGuest(config({ focus: false, hideComments: true }))
    expect(html.hasAttribute('data-forca-focus')).toBe(false)
    expect(html.hasAttribute('data-forca-no-comments')).toBe(true)
    expect(document.querySelectorAll('#forca-video-focus')).toHaveLength(1)
    expect(VIDEO_FOCUS_CSS).toContain('html[data-forca-focus] #related')
  })
})

describe('video settings', () => {
  it('fills in defaults and drops unknown kinds', () => {
    expect(toVideoSettings(null)).toEqual({
      ai: true,
      segments: true,
      skip: ['sponsor'],
      focus: false,
      hideComments: false,
      speedPerChannel: true,
      translateTo: null,
      hoverCards: false,
      playlist: false,
      place: 'youtube'
    })
    expect(toVideoSettings({ place: 'sidebar' }).place).toBe('sidebar')
    expect(toVideoSettings({ place: 'youtube' }).place).toBe('youtube')
    expect(toVideoSettings({ place: 'below' }).place).toBe('below')
    expect(toVideoSettings({ place: 'floating' }).place).toBe('floating')
    expect(toVideoSettings({ place: 'page' }).place).toBe('page')
    expect(toVideoSettings({ place: 'left' }).place).toBe('youtube')
    expect(toVideoSettings({ translateTo: 'ro' }).translateTo).toBe('ro')
    expect(toVideoSettings({ translateTo: 'xx' }).translateTo).toBeNull()
    expect(toVideoSettings({ skip: ['intro', 'nope', 'sponsor'], focus: true }).skip).toEqual([
      'sponsor',
      'intro'
    ])
  })

  it('remembers channel speeds, forgets normal speed, drops bad values', () => {
    expect(toChannelSpeeds({ a: 1.5, b: 9, c: 'x' })).toEqual({ a: 1.5 })
    const speeds = withChannelSpeed({ a: 1.5 }, 'b', 2)
    expect(speeds).toEqual({ a: 1.5, b: 2 })
    expect(withChannelSpeed(speeds, 'a', 1)).toEqual({ b: 2 })
  })
})
