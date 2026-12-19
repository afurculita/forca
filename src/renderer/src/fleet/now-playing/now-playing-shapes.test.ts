import { describe, expect, it } from 'vitest'
import {
  FOCUS_STACK_KEY,
  flipStack,
  minutesLeft,
  nextPodcastRate,
  nowPlayingShape,
  shownStackKey,
  stackKeys,
  videosToPause,
  type NowPlayingEntry
} from './now-playing-model'
import { toNowPlayingSettings } from './now-playing-settings'

const base = { kind: 'audio' as const, url: 'https://example.com/', duration: 240, actions: [] }

describe('nowPlayingShape', () => {
  it('keeps video as video', () => {
    expect(nowPlayingShape({ ...base, kind: 'video' })).toBe('video')
  })

  it('calls podcast sites and episode pages podcasts', () => {
    expect(nowPlayingShape({ ...base, url: 'https://overcast.fm/+abc' })).toBe('podcast')
    expect(nowPlayingShape({ ...base, url: 'https://play.pocketcasts.com/podcasts/x' })).toBe(
      'podcast'
    )
    expect(nowPlayingShape({ ...base, url: 'https://open.spotify.com/episode/123' })).toBe(
      'podcast'
    )
  })

  it('calls audio with tracks music, and long audio without tracks a podcast', () => {
    expect(nowPlayingShape({ ...base, actions: ['nexttrack'], duration: 4000 })).toBe('music')
    expect(nowPlayingShape({ ...base, actions: ['seekforward'] })).toBe('podcast')
    expect(nowPlayingShape({ ...base, duration: 3000 })).toBe('podcast')
    expect(nowPlayingShape(base)).toBe('music')
    expect(nowPlayingShape({ ...base, duration: null })).toBe('music')
  })
})

describe('podcast helpers', () => {
  it('steps the speed and goes back to 1×', () => {
    expect(nextPodcastRate(1)).toBe(1.25)
    expect(nextPodcastRate(1.5)).toBe(1.75)
    expect(nextPodcastRate(2)).toBe(1)
    expect(nextPodcastRate(0.8)).toBe(1)
  })

  it('counts the minutes left, rounded up', () => {
    expect(minutesLeft({ time: 60, duration: 2400 })).toBe(39)
    expect(minutesLeft({ time: 10, duration: null })).toBeNull()
  })
})

function entry(pageId: string, startedAt: number, paused = false): NowPlayingEntry {
  return {
    title: pageId,
    artist: '',
    album: '',
    artwork: null,
    kind: 'audio',
    paused,
    ended: false,
    time: 0,
    duration: 100,
    rate: 1,
    volume: 1,
    muted: false,
    actions: [],
    pip: false,
    pageId,
    tabId: 't',
    worktreeId: 'w',
    url: 'https://example.com/',
    faviconUrl: null,
    startedAt,
    readAt: startedAt
  }
}

describe('the stack', () => {
  const byPage = { a: entry('a', 1), b: entry('b', 2), c: entry('c', 3, true) }

  it('puts the newest sound on top, paused ones after, and the Focus sound last', () => {
    expect(stackKeys(byPage, false)).toEqual(['b', 'a', 'c'])
    expect(stackKeys(byPage, true)).toEqual(['b', 'a', 'c', FOCUS_STACK_KEY])
    expect(stackKeys({}, true)).toEqual([FOCUS_STACK_KEY])
  })

  it('shows the picked card while it is there, else the top one', () => {
    expect(shownStackKey(['b', 'a'], 'a')).toBe('a')
    expect(shownStackKey(['b', 'a'], 'gone')).toBe('b')
    expect(shownStackKey([], null)).toBeNull()
  })

  it('flips round both ways', () => {
    expect(flipStack(['b', 'a', 'c'], 'b', 1)).toBe('a')
    expect(flipStack(['b', 'a', 'c'], 'c', 1)).toBe('b')
    expect(flipStack(['b', 'a', 'c'], 'b', -1)).toBe('c')
    expect(flipStack([], null, 1)).toBeNull()
  })
})

describe('videosToPause', () => {
  const video = (pageId: string, startedAt: number, readAt: number, paused = false) => ({
    ...entry(pageId, startedAt, paused),
    kind: 'video' as const,
    readAt
  })

  it('pauses the other videos that play when a video just started', () => {
    const next = video('b', 50, 50)
    const byPage = { a: video('a', 10, 50), b: next, m: entry('m', 20), p: video('p', 5, 50, true) }
    expect(videosToPause(next, byPage)).toEqual(['a'])
  })

  it('does nothing for a video that kept playing, a paused one, or music', () => {
    const byPage = { a: video('a', 10, 50) }
    expect(videosToPause(video('b', 40, 50), byPage)).toEqual([])
    expect(videosToPause(video('b', 50, 50, true), byPage)).toEqual([])
    expect(videosToPause({ ...entry('m', 50), readAt: 50 }, byPage)).toEqual([])
  })
})

describe('toNowPlayingSettings', () => {
  it('pauses the other video by default and keeps a saved choice', () => {
    expect(toNowPlayingSettings(null)).toEqual({ pauseOtherVideo: true, openWhenLeaving: true })
    expect(toNowPlayingSettings({ pauseOtherVideo: false })).toEqual({
      pauseOtherVideo: false,
      openWhenLeaving: true
    })
    expect(toNowPlayingSettings({ openWhenLeaving: false }).openWhenLeaving).toBe(false)
    expect(toNowPlayingSettings({ pauseOtherVideo: 'no' }).pauseOtherVideo).toBe(true)
  })
})
