// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readPlaylistInGuest } from '../../../../shared/fleet/video/video-guest-scripts'
import { VIDEO_FOCUS_CSS, installVideoWatchInGuest } from './video-watch-script'

describe('reading the playlist a video plays from', () => {
  it('reads the list id, title and videos in order, once each', () => {
    window.history.replaceState(null, '', '/watch?v=aaaaaaaaaaa&list=PL123')
    const item = (id: string, title: string) =>
      `<ytd-playlist-panel-video-renderer><a href="/watch?v=${id}&list=PL123"><span id="video-title"> ${title} </span></a></ytd-playlist-panel-video-renderer>`
    document.body.innerHTML = `<ytd-playlist-panel-renderer><div id="header-description"><h3>Neural networks</h3></div>${item('aaaaaaaaaaa', 'One')}${item('bbbbbbbbbbb', 'Two')}${item('aaaaaaaaaaa', 'One again')}</ytd-playlist-panel-renderer>`
    expect(readPlaylistInGuest(document)).toEqual({
      listId: 'PL123',
      title: 'Neural networks',
      videos: [
        { videoId: 'aaaaaaaaaaa', title: 'One' },
        { videoId: 'bbbbbbbbbbb', title: 'Two' }
      ]
    })
  })

  it('gives nothing without a list', () => {
    window.history.replaceState(null, '', '/watch?v=aaaaaaaaaaa')
    document.body.innerHTML = '<ytd-playlist-panel-renderer></ytd-playlist-panel-renderer>'
    expect(readPlaylistInGuest(document)).toBeNull()
  })
})

describe('the ⌥-hover report', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    document.body.innerHTML = ''
    delete (window as unknown as { __forcaWatch?: unknown }).__forcaWatch
  })

  it('reports the video under the pointer after a moment, only while ⌥ is held', () => {
    vi.useFakeTimers()
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {})
    document.body.innerHTML =
      '<ytd-rich-item-renderer><a href="/watch?v=fixture0002"><img></a><h3 id="video-title">A video</h3></ytd-rich-item-renderer>'
    installVideoWatchInGuest({
      videoId: '',
      skip: [],
      speed: null,
      focus: false,
      hideComments: false,
      hover: true,
      css: VIDEO_FOCUS_CSS
    })
    const image = document.querySelector('img')!
    image.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    vi.advanceTimersByTime(400)
    expect(debug).not.toHaveBeenCalled()
    image.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, altKey: true }))
    vi.advanceTimersByTime(400)
    expect(debug).toHaveBeenCalledTimes(1)
    const sent = String(debug.mock.calls[0][0])
    expect(sent.startsWith('__forca_hover__')).toBe(true)
    expect(JSON.parse(sent.slice('__forca_hover__'.length))).toMatchObject({
      videoId: 'fixture0002',
      title: 'A video'
    })
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(debug).toHaveBeenLastCalledWith('__forca_hover__null')
  })
})
