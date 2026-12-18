// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import {
  PAUSED_READ_EVERY,
  findPageHome,
  nextEntry,
  nowPlayingList,
  pagesToRead,
  playedFraction,
  playingWorktreesKey,
  topNowPlaying,
  toNowPlayingMedia,
  type NowPlayingEntry,
  type NowPlayingMedia
} from './now-playing-model'
import { NOW_PLAYING_READ_SCRIPT, nowPlayingCommandScript } from './now-playing-scripts'

const MEDIA: NowPlayingMedia = {
  title: 'The Physics of A.I.',
  artist: 'ScienceClic English',
  album: '',
  artwork: null,
  kind: 'video',
  paused: false,
  ended: false,
  time: 12,
  duration: 1910,
  rate: 1,
  volume: 1,
  muted: false,
  actions: [],
  pip: false
}
const HOME = { tabId: 'tab-1', worktreeId: 'wt-1', url: 'https://example.com/v', faviconUrl: null }

function entry(pageId: string, paused: boolean, startedAt: number): NowPlayingEntry {
  return { ...MEDIA, ...HOME, pageId, paused, startedAt, readAt: startedAt }
}

describe('toNowPlayingMedia', () => {
  it('keeps a good answer and cleans odd fields', () => {
    const media = toNowPlayingMedia({
      ...MEDIA,
      title: '  The Physics of A.I.  ',
      artwork: 'javascript:alert(1)',
      duration: null,
      volume: 4,
      actions: ['nexttrack', 3]
    })
    expect(media).toMatchObject({
      title: 'The Physics of A.I.',
      artwork: null,
      duration: null,
      volume: 1,
      actions: ['nexttrack']
    })
  })

  it('says nothing for missing or broken answers', () => {
    expect(toNowPlayingMedia(null)).toBeNull()
    expect(toNowPlayingMedia('x')).toBeNull()
    expect(toNowPlayingMedia({ ...MEDIA, time: Number.NaN })).toBeNull()
  })
})

describe('findPageHome', () => {
  it('finds the tab and workspace of a page', () => {
    const pages = {
      'tab-1': [{ id: 'p1', workspaceId: 'tab-1', worktreeId: 'wt-1', url: 'u', faviconUrl: null }]
    }
    expect(findPageHome(pages, 'p1')).toEqual({
      tabId: 'tab-1',
      worktreeId: 'wt-1',
      url: 'u',
      faviconUrl: null
    })
    expect(findPageHome(pages, 'gone')).toBeNull()
  })
})

describe('nextEntry', () => {
  it('keeps the start time while the same thing keeps playing', () => {
    const first = nextEntry(undefined, 'p1', MEDIA, HOME, 100)
    expect(first.startedAt).toBe(100)
    expect(nextEntry(first, 'p1', { ...MEDIA, time: 13 }, HOME, 200).startedAt).toBe(100)
  })

  it('starts again after a pause or a new video', () => {
    const paused = nextEntry(undefined, 'p1', { ...MEDIA, paused: true }, HOME, 100)
    expect(nextEntry(paused, 'p1', MEDIA, HOME, 300).startedAt).toBe(300)
    const playing = nextEntry(undefined, 'p1', MEDIA, HOME, 100)
    expect(nextEntry(playing, 'p1', { ...MEDIA, title: 'Next one' }, HOME, 400).startedAt).toBe(400)
  })
})

describe('nowPlayingList', () => {
  it('puts playing first, newest on top', () => {
    const list = nowPlayingList({
      a: entry('a', true, 900),
      b: entry('b', false, 100),
      c: entry('c', false, 500)
    })
    expect(list.map((item) => item.pageId)).toEqual(['c', 'b', 'a'])
  })
})

describe('rail helpers', () => {
  it('shows the newest playing thing and never a finished one', () => {
    const done = { ...entry('d', false, 999), ended: true }
    expect(
      topNowPlaying({ d: done, a: entry('a', true, 5), b: entry('b', false, 1) })?.pageId
    ).toBe('b')
    expect(topNowPlaying({ d: done })).toBeNull()
  })

  it('fills the ring by time played; live streams count as full', () => {
    expect(playedFraction({ time: 30, duration: 120 })).toBe(0.25)
    expect(playedFraction({ time: 500, duration: 120 })).toBe(1)
    expect(playedFraction({ time: 30, duration: null })).toBe(1)
  })
})

describe('playingWorktreesKey', () => {
  it('lists workspaces that play now, once each, and stays the same as time moves', () => {
    const a = { ...entry('a', false, 1), worktreeId: 'wt-2' }
    const b = { ...entry('b', false, 1), worktreeId: 'wt-1' }
    const c = { ...entry('c', true, 1), worktreeId: 'wt-3' }
    const d = { ...entry('d', false, 1), worktreeId: 'wt-1', time: 99 }
    expect(playingWorktreesKey({ a, b, c, d })).toBe('wt-1\nwt-2')
    expect(playingWorktreesKey({ c })).toBe('')
  })
})

describe('pagesToRead', () => {
  it('reads pages with sound and playing pages every tick, paused ones now and then', () => {
    const entries = { a: entry('a', false, 1), b: entry('b', true, 1) }
    expect(pagesToRead({ audible: { x: true }, entries, tick: 1 }).sort()).toEqual(['a', 'x'])
    expect(pagesToRead({ audible: {}, entries, tick: PAUSED_READ_EVERY }).sort()).toEqual([
      'a',
      'b'
    ])
  })
})

describe('page scripts', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    delete (window as unknown as Record<string, unknown>).__forcaNowPlaying
  })

  // eslint-disable-next-line no-eval -- the scripts are strings Forca sends into pages
  const run = (script: string): unknown => (0, eval)(script)

  it('reads nothing on a page with no media', () => {
    expect(run(NOW_PLAYING_READ_SCRIPT)).toBeNull()
  })

  it('reads the main element and the page title', () => {
    document.title = 'A video - Site'
    document.body.innerHTML = '<audio></audio><video></video>'
    const media = toNowPlayingMedia(run(NOW_PLAYING_READ_SCRIPT))
    expect(media).toMatchObject({ title: 'A video - Site', paused: true, time: 0 })
  })

  it('seeks, mutes and changes speed', async () => {
    document.body.innerHTML = '<video></video>'
    const video = document.querySelector('video')!
    expect(await run(nowPlayingCommandScript({ type: 'seekTo', time: 42 }))).toBe(true)
    expect(video.currentTime).toBe(42)
    await run(nowPlayingCommandScript({ type: 'seekBy', seconds: -100 }))
    expect(video.currentTime).toBe(0)
    await run(nowPlayingCommandScript({ type: 'mute', muted: true }))
    expect(video.muted).toBe(true)
    await run(nowPlayingCommandScript({ type: 'rate', rate: 1.5 }))
    expect(video.playbackRate).toBe(1.5)
  })

  it('calls the media session action the page set after Forca first read it', async () => {
    // happy-dom has no media session; a stand-in with the same setActionHandler shape.
    const session = { metadata: null, setActionHandler: (): void => undefined }
    Object.defineProperty(navigator, 'mediaSession', { value: session, configurable: true })
    document.body.innerHTML = '<video></video>'
    run(NOW_PLAYING_READ_SCRIPT)
    const calls: string[] = []
    navigator.mediaSession.setActionHandler('nexttrack', (details) => {
      calls.push(details.action)
    })
    expect(await run(nowPlayingCommandScript({ type: 'next' }))).toBe(true)
    expect(calls).toEqual(['nexttrack'])
    const media = toNowPlayingMedia(run(NOW_PLAYING_READ_SCRIPT))
    expect(media?.actions).toEqual(['nexttrack'])
  })
})
