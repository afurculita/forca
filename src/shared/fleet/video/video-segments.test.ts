import { describe, expect, it } from 'vitest'
import { parseVideoSegments } from './video-segments'

const row = (over: Record<string, unknown>) => ({
  category: 'sponsor',
  actionType: 'skip',
  segment: [10, 40],
  UUID: 'abc',
  ...over
})

describe('parseVideoSegments', () => {
  it('keeps only the asked video, skip rows and known kinds, sorted by start', () => {
    const raw = [
      { videoID: 'other', segments: [row({ UUID: 'x' })] },
      {
        videoID: 'aircAruvnKk',
        segments: [
          row({ UUID: 'late', segment: [1105.85, 1133] }),
          row({ UUID: 'intro', category: 'intro', segment: [0, 4.2] }),
          row({ UUID: 'mute', actionType: 'mute' }),
          row({ UUID: 'chapter', category: 'chapter' }),
          row({ UUID: 'tiny', segment: [5, 5.5] }),
          row({ UUID: 'bad', segment: ['a', 9] })
        ]
      }
    ]
    expect(parseVideoSegments(raw, 'aircAruvnKk')).toEqual([
      { id: 'intro', category: 'intro', start: 0, end: 4.2 },
      { id: 'late', category: 'sponsor', start: 1105.85, end: 1133 }
    ])
  })

  it('gives nothing for odd replies', () => {
    expect(parseVideoSegments(null, 'a')).toEqual([])
    expect(parseVideoSegments({ videoID: 'a' }, 'a')).toEqual([])
    expect(parseVideoSegments([{ videoID: 'a', segments: 'no' }], 'a')).toEqual([])
  })
})
