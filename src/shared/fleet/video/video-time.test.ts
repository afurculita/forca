import { describe, expect, it } from 'vitest'
import {
  chapterAt,
  chaptersFromDescription,
  formatVideoTime,
  parseVideoTime,
  videoIdFromUrl,
  videoTimeLink
} from './video-time'

describe('videoIdFromUrl', () => {
  it('reads the id of a watch page on any host', () => {
    expect(videoIdFromUrl('https://www.youtube.com/watch?v=aircAruvnKk&t=30s')).toBe('aircAruvnKk')
    expect(videoIdFromUrl('http://127.0.0.1:4100/watch?v=fixture01')).toBe('fixture01')
  })

  it('ignores other pages and odd ids', () => {
    expect(videoIdFromUrl('https://www.youtube.com/')).toBeNull()
    expect(videoIdFromUrl('https://www.youtube.com/results?search_query=x')).toBeNull()
    expect(videoIdFromUrl('https://www.youtube.com/watch?v=<script>')).toBeNull()
    expect(videoIdFromUrl('file:///watch?v=aircAruvnKk')).toBeNull()
    expect(videoIdFromUrl('not a url')).toBeNull()
  })
})

describe('times', () => {
  it('formats and parses both ways', () => {
    expect(formatVideoTime(4)).toBe('0:04')
    expect(formatVideoTime(754.9)).toBe('12:34')
    expect(formatVideoTime(3723)).toBe('1:02:03')
    expect(parseVideoTime('0:04')).toBe(4)
    expect(parseVideoTime('12:34')).toBe(754)
    expect(parseVideoTime('1:02:03')).toBe(3723)
    expect(parseVideoTime('1:75')).toBeNull()
    expect(parseVideoTime('soon')).toBeNull()
  })

  it('links to a moment', () => {
    expect(videoTimeLink('aircAruvnKk', 214.6)).toBe('https://youtu.be/aircAruvnKk?t=214')
  })
})

describe('chaptersFromDescription', () => {
  it('reads chapters written in the description', () => {
    const description = [
      'A video about networks.',
      '0:00 Introduction example',
      '1:07 - Series preview',
      '(2:42) What are neurons?',
      '1:02:03 | The end',
      'Thanks for watching'
    ].join('\n')
    expect(chaptersFromDescription(description)).toEqual([
      { start: 0, title: 'Introduction example' },
      { start: 67, title: 'Series preview' },
      { start: 162, title: 'What are neurons?' },
      { start: 3723, title: 'The end' }
    ])
  })

  it('follows YouTube rules: three or more, from 0:00, in order', () => {
    expect(chaptersFromDescription('0:00 A\n1:00 B')).toEqual([])
    expect(chaptersFromDescription('0:10 A\n1:00 B\n2:00 C')).toEqual([])
    expect(chaptersFromDescription('0:00 A\n2:00 B\n1:00 C')).toEqual([])
  })

  it('finds the chapter playing', () => {
    const chapters = chaptersFromDescription('0:00 A\n1:00 B\n2:00 C')
    expect(chapterAt(chapters, 0)).toBe(0)
    expect(chapterAt(chapters, 61)).toBe(1)
    expect(chapterAt(chapters, 500)).toBe(2)
    expect(chapterAt([], 5)).toBe(-1)
  })
})
