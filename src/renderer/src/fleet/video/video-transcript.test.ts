import { describe, expect, it } from 'vitest'
import { notesMarkdown, transcriptMarkdown, transcriptText } from './video-export'
import { groupByChapter, lineAt, searchLines, toVideoInfo, toVideoLines } from './video-transcript'

const guestInfo = {
  videoId: 'aircAruvnKk',
  title: 'But what is a neural network?',
  channel: '3Blue1Brown',
  lengthSeconds: 1120,
  description: '0:00 Intro\n1:00 Middle\n2:00 End',
  chapters: [],
  hasCaptions: true
}

describe('toVideoInfo', () => {
  it('reads the page facts and falls back to chapters in the description', () => {
    const info = toVideoInfo(guestInfo)
    expect(info?.videoId).toBe('aircAruvnKk')
    expect(info?.chapters).toEqual([
      { start: 0, title: 'Intro' },
      { start: 60, title: 'Middle' },
      { start: 120, title: 'End' }
    ])
  })

  it('prefers the chapters the page lists', () => {
    const info = toVideoInfo({
      ...guestInfo,
      chapters: [
        { time: '0:00', title: 'Introduction example' },
        { time: '1:07', title: 'Series preview' },
        { time: 'bad', title: 'Dropped' }
      ]
    })
    expect(info?.chapters).toEqual([
      { start: 0, title: 'Introduction example' },
      { start: 67, title: 'Series preview' }
    ])
  })

  it('gives null for anything that is not a video', () => {
    expect(toVideoInfo(null)).toBeNull()
    expect(toVideoInfo({ videoId: '<b>' })).toBeNull()
    expect(toVideoInfo('aircAruvnKk')).toBeNull()
  })
})

describe('transcript lines', () => {
  const lines = toVideoLines({
    lines: [
      { time: '0:14', text: 'And I want you to take a moment.' },
      { time: '0:04', text: 'This is a 3.  It is  sloppy.' },
      { time: '0:04', text: 'This is a 3. It is sloppy.' },
      { time: 'x', text: 'no time' },
      { time: '1:05', text: '' },
      { time: '1:30', text: 'Weights and biases.' }
    ]
  })

  it('keeps timed, non-empty, unique lines in order', () => {
    expect(lines).toEqual([
      { t: 4, text: 'This is a 3. It is sloppy.' },
      { t: 14, text: 'And I want you to take a moment.' },
      { t: 90, text: 'Weights and biases.' }
    ])
    expect(toVideoLines(null)).toEqual([])
  })

  it('finds the line being said', () => {
    expect(lineAt(lines, 0)).toBe(-1)
    expect(lineAt(lines, 4)).toBe(0)
    expect(lineAt(lines, 50)).toBe(1)
    expect(lineAt(lines, 5000)).toBe(2)
  })

  it('groups lines under chapters', () => {
    expect(
      groupByChapter(lines, [
        { start: 0, title: 'A' },
        { start: 60, title: 'B' }
      ])
    ).toEqual([
      { chapter: { start: 0, title: 'A' }, from: 0, to: 2 },
      { chapter: { start: 60, title: 'B' }, from: 2, to: 3 }
    ])
    expect(groupByChapter(lines, [])).toEqual([{ chapter: null, from: 0, to: 3 }])
  })

  it('searches every word, any case', () => {
    expect(searchLines(lines, 'WEIGHTS biases')).toEqual([2])
    expect(searchLines(lines, 'is')).toEqual([0])
    expect(searchLines(lines, '  ')).toEqual([])
  })

  it('exports text and Markdown with time links', () => {
    const info = toVideoInfo({ ...guestInfo, description: '' })
    if (!info) {
      throw new Error('no info')
    }
    expect(transcriptText(lines).split('\n')[0]).toBe('0:04 This is a 3. It is sloppy.')
    const markdown = transcriptMarkdown(
      { ...info, chapters: [{ start: 0, title: 'Start' }] },
      lines
    )
    expect(markdown).toContain('# But what is a neural network?')
    expect(markdown).toContain('## Start')
    expect(markdown).toContain('[1:30](https://youtu.be/aircAruvnKk?t=90) Weights and biases.')
    const notes = notesMarkdown(info, [
      { id: 'b', t: 90, text: 'second\nline', at: 2 },
      { id: 'a', t: 4, text: 'first', at: 1 }
    ])
    expect(notes.split('\n').slice(-3, -1)).toEqual([
      '- [0:04](https://youtu.be/aircAruvnKk?t=4) first',
      '- [1:30](https://youtu.be/aircAruvnKk?t=90) second line'
    ])
  })
})
