import { describe, expect, it } from 'vitest'
import { contextChipLabel } from '../tab-chat/tab-context-build'
import { buildVideoAskContext, transcriptAround, videoChipLabel } from './video-ask-context'
import { linkVideoTimes, videoTimeFromHref } from './video-answer-times'
import type { VideoInfo } from './video-transcript'

const info: VideoInfo = {
  videoId: 'aircAruvnKk',
  title: 'But what is a neural network?',
  channel: '3Blue1Brown',
  lengthSeconds: 1120,
  description: '',
  chapters: [
    { start: 0, title: 'Intro' },
    { start: 60, title: 'Layers' }
  ],
  hasCaptions: true
}

const lines = Array.from({ length: 10 }, (_, index) => ({ t: index * 10, text: `line ${index}` }))

describe('video context for Ask', () => {
  it('sends the chapters and the transcript with times, and where the video is', () => {
    const context = buildVideoAskContext({
      info,
      lines,
      now: 214,
      url: 'https://youtube.com/watch?v=x'
    })
    expect(context.kind).toBe('page')
    expect(context.title).toBe('But what is a neural network?')
    expect(context.body).toContain('Chapters:\n0:00 Intro\n1:00 Layers')
    expect(context.body).toContain('[0:50] line 5')
    expect(context.facts?.['Playing at']).toBe('3:34')
    expect(context.facts?.['Point at moments']).toContain('[m:ss]')
    for (const [key, value] of Object.entries(context.facts ?? {})) {
      expect(key.length).toBeLessThanOrEqual(60)
      expect(value.length).toBeLessThanOrEqual(500)
    }
  })

  it('says so when the video has no transcript', () => {
    expect(buildVideoAskContext({ info, lines: [], now: 0, url: '' }).body).toContain(
      '(this video has no transcript)'
    )
  })

  it('keeps the lines around the moment playing when the transcript is long', () => {
    // Each line is "[m:ss] line n" (14 chars + newline); 3 lines fit in 45.
    expect(transcriptAround(lines, 50, 45).split('\n')).toEqual([
      '[0:40] line 4',
      '[0:50] line 5',
      '[1:00] line 6'
    ])
    expect(transcriptAround(lines, 0, 30).split('\n')).toEqual(['[0:00] line 0', '[0:10] line 1'])
    expect(transcriptAround(lines, 50, 10_000).split('\n')).toHaveLength(10)
  })

  it('labels the chip with the channel and the time', () => {
    const context = buildVideoAskContext({
      info,
      lines,
      now: 214,
      url: 'https://youtube.com/watch?v=x'
    })
    expect(videoChipLabel(context)).toBe('▶︎ 3Blue1Brown · transcript · at 3:34')
    expect(contextChipLabel(context)).toBe('▶︎ 3Blue1Brown · transcript · at 3:34')
    expect(
      contextChipLabel({ kind: 'page', title: 'T', location: 'https://example.com/', body: '' })
    ).toBe('example.com')
  })
})

describe('times in answers', () => {
  it('links [m:ss] times outside code', () => {
    expect(linkVideoTimes('See [3:34] and [1:02:03].')).toBe(
      'See [3:34](#forca-video-t=214) and [1:02:03](#forca-video-t=3723).'
    )
    expect(linkVideoTimes('Keep `[3:34]` and\n```\n[0:10]\n```\nbut [0:10]')).toBe(
      'Keep `[3:34]` and\n```\n[0:10]\n```\nbut [0:10](#forca-video-t=10)'
    )
    expect(linkVideoTimes('A link [1:00](https://x) and a ratio 16:9 and [9:99].')).toBe(
      'A link [1:00](https://x) and a ratio 16:9 and [9:99].'
    )
  })

  it('reads the time back from a link, even with a sanitizer prefix', () => {
    expect(videoTimeFromHref('#forca-video-t=214')).toBe(214)
    expect(videoTimeFromHref('#user-content-forca-video-t=214')).toBe(214)
    expect(videoTimeFromHref('https://example.com/#t=214')).toBeNull()
    expect(videoTimeFromHref(null)).toBeNull()
  })
})
