import { describe, expect, it } from 'vitest'
import {
  FOCUS_STACK_KEY,
  flipStack,
  minutesLeft,
  nextPodcastRate,
  nowPlayingShape,
  shownStackKey,
  stackKeys,
  type NowPlayingEntry
} from './now-playing-model'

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
