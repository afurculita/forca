import { describe, expect, it } from 'vitest'
import { parseIconAiReply, readmeForIconAi } from './icon-ai-pick'

const NAMES = ['Folder', 'Globe', 'Database', 'Sparkles']

describe('parseIconAiReply', () => {
  it('keeps a known icon (any case, canonical name) and one emoji, with one-line reasons', () => {
    const raw =
      'Sure!\n```json\n{"icon":"globe","iconReason":"A public\n website","emoji":"🎙️","emojiReason":"Podcasts"}\n```'
    expect(parseIconAiReply(raw, NAMES)).toEqual({
      icon: { name: 'Globe', why: 'A public website' },
      emoji: { emoji: '🎙️', why: 'Podcasts' }
    })
  })

  it('drops an icon the app cannot draw and text posing as an emoji', () => {
    expect(
      parseIconAiReply('{"icon":"Microphone","emoji":"🎧","emojiReason":"audio"}', NAMES)
    ).toEqual({ icon: null, emoji: { emoji: '🎧', why: 'audio' } })
    expect(parseIconAiReply('{"icon":"Database","emoji":"DB"}', NAMES)).toEqual({
      icon: { name: 'Database', why: '' },
      emoji: null
    })
    expect(parseIconAiReply('{"emoji":"👩🏽‍💻"}', NAMES)?.emoji?.emoji).toBe('👩🏽‍💻')
  })

  it('returns null for no JSON, broken JSON, or nothing usable', () => {
    expect(parseIconAiReply('I think a globe fits.', NAMES)).toBeNull()
    expect(parseIconAiReply('{"icon": "Globe",', NAMES)).toBeNull()
    expect(parseIconAiReply('{"icon":"Rocket2","emoji":"abc"}', NAMES)).toBeNull()
    expect(parseIconAiReply('["Globe"]', NAMES)).toBeNull()
  })
})

describe('readmeForIconAi', () => {
  it('drops badges, images, HTML and link targets, and keeps at most 1500 characters', () => {
    const readme =
      '<p align="center"><img src="x.png"></p>\n[![CI](https://ci/badge.svg)](https://ci)\n# Pod\n\nA [podcast](https://pod.example) pad.'
    expect(readmeForIconAi(readme)).toBe('# Pod\nA podcast pad.')
    expect(readmeForIconAi('a'.repeat(5000))).toHaveLength(1500)
  })
})
