import { describe, expect, it } from 'vitest'
import { buildVideoPlaylistPrompt, parseVideoPlaylist } from './video-playlist'

describe('the playlist summary', () => {
  it('lists the videos in order with their short summaries', () => {
    const prompt = buildVideoPlaylistPrompt({
      pageId: 'p',
      title: 'Neural networks',
      language: 'Romanian',
      videos: [
        { videoId: 'aaaaaaaaaaa', title: 'One', short: 'Neurons  and\nlayers.' },
        { videoId: 'bbbbbbbbbbb', title: 'Two', short: '' }
      ]
    })
    expect(prompt.startsWith('You sum up a YouTube playlist')).toBe(true)
    expect(prompt).toContain('- Write in Romanian.')
    expect(prompt).toContain('1. [aaaaaaaaaaa] One - Neurons and layers.')
    expect(prompt).toContain('2. [bbbbbbbbbbb] Two - (no summary)')
  })

  it('keeps only videos that were asked about, once each', () => {
    const raw = JSON.stringify({
      overview: ' A course. ',
      videos: [
        { videoId: 'aaaaaaaaaaa', line: 'The structure.' },
        { videoId: 'zzzzzzzzzzz', line: 'Not in the list.' },
        { videoId: 'aaaaaaaaaaa', line: 'Twice.' },
        { videoId: 'bbbbbbbbbbb', line: '' }
      ]
    })
    expect(parseVideoPlaylist(raw, ['aaaaaaaaaaa', 'bbbbbbbbbbb'])).toEqual({
      overview: 'A course.',
      videos: [{ videoId: 'aaaaaaaaaaa', line: 'The structure.' }]
    })
    expect(parseVideoPlaylist('{"overview":"","videos":[]}', ['a'])).toBeNull()
  })
})
