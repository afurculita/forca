import { describe, expect, it } from 'vitest'
import { linesAroundMoment, mergeTimedLines, sameLines, snapshotLines } from './server-log-lines'

describe('snapshotLines', () => {
  it('strips colors, keeps the last drawing of a redrawn line, and drops trailing blanks', () => {
    expect(
      snapshotLines('\u001b[32mready\u001b[0m\r\nbuilding 10%\rbuilding 100%\r\n\r\n')
    ).toEqual(['ready', 'building 100%'])
  })
})

describe('mergeTimedLines', () => {
  it('gives no time to lines already there on the first read', () => {
    expect(mergeTimedLines(null, ['a', 'b'], 100)).toEqual([
      { text: 'a', at: null },
      { text: 'b', at: null }
    ])
  })

  it('keeps old times and stamps lines added since', () => {
    const first = mergeTimedLines(null, ['a', 'b'], 100)
    expect(mergeTimedLines(first, ['a', 'b', 'c'], 200)).toEqual([
      { text: 'a', at: null },
      { text: 'b', at: null },
      { text: 'c', at: 200 }
    ])
  })

  it('follows lines that scrolled off the top', () => {
    const before = [
      { text: 'a', at: 1 },
      { text: 'b', at: 2 },
      { text: 'c', at: 3 }
    ]
    expect(mergeTimedLines(before, ['b', 'c', 'd'], 9)).toEqual([
      { text: 'b', at: 2 },
      { text: 'c', at: 3 },
      { text: 'd', at: 9 }
    ])
  })

  it('stamps a redrawn last line anew but keeps it while unchanged', () => {
    const before = [
      { text: 'a', at: 1 },
      { text: 'spin |', at: 2 }
    ]
    expect(mergeTimedLines(before, ['a', 'spin /'], 5)).toEqual([
      { text: 'a', at: 1 },
      { text: 'spin /', at: 5 }
    ])
    expect(mergeTimedLines(before, ['a', 'spin |'], 5)).toEqual(before)
  })

  it('stamps everything when the terminal was cleared', () => {
    const before = [
      { text: 'a', at: 1 },
      { text: 'b', at: 2 },
      { text: 'c', at: 3 }
    ]
    expect(mergeTimedLines(before, ['x', 'y'], 7)).toEqual([
      { text: 'x', at: 7 },
      { text: 'y', at: 7 }
    ])
  })

  it('leaves new lines without a time after a gap', () => {
    const before = [{ text: 'a', at: 1 }]
    expect(mergeTimedLines(before, ['a', 'b'], null)).toEqual([
      { text: 'a', at: 1 },
      { text: 'b', at: null }
    ])
  })
})

describe('sameLines', () => {
  it('compares text and time', () => {
    expect(sameLines([{ text: 'a', at: 1 }], [{ text: 'a', at: 1 }])).toBe(true)
    expect(sameLines([{ text: 'a', at: 1 }], [{ text: 'a', at: 2 }])).toBe(false)
  })
})

describe('linesAroundMoment', () => {
  const lines = [
    { text: 'old', at: null },
    { text: 'GET / 200', at: 10_000 },
    { text: 'GET /api 500', at: 20_000 },
    { text: 'Error: boom', at: 20_500 },
    { text: 'later', at: 40_000 }
  ]

  it('marks the lines printed around the moment', () => {
    expect(linesAroundMoment(lines, 19_800, 5_000)).toEqual({ kind: 'lines', first: 2, last: 3 })
  })

  it('falls back to the first line printed after a quiet moment', () => {
    expect(linesAroundMoment(lines, 30_000, 5_000)).toEqual({ kind: 'lines', first: 4, last: 4 })
  })

  it('says when the moment came before the log opened', () => {
    expect(linesAroundMoment(lines, 1_000, 5_000)).toEqual({ kind: 'before-log' })
  })

  it('says when nothing was printed since', () => {
    expect(linesAroundMoment(lines, 50_000, 5_000)).toEqual({ kind: 'no-output' })
  })
})
