import { describe, expect, it } from 'vitest'
import {
  keySentences,
  saidChars,
  searchSentences,
  sentenceAt,
  toArticle,
  toSentences
} from './video-article'

const lines = [
  { t: 0, text: 'This is a 3, sloppily written' },
  { t: 4, text: 'at a low resolution. Your brain' },
  { t: 8, text: 'has no trouble with it.' },
  { t: 12, text: '>> Why is that?' },
  { t: 14, text: '>> Layers of neurons.' }
]

describe('toSentences', () => {
  it('joins caption pieces into sentences and times a sentence starting mid-line', () => {
    const sentences = toSentences(lines)
    expect(sentences.map((s) => s.text)).toEqual([
      'This is a 3, sloppily written at a low resolution.',
      'Your brain has no trouble with it.',
      'Why is that?',
      'Layers of neurons.'
    ])
    expect(sentences[0]).toMatchObject({ t: 0, line: 0, turn: false })
    // "Your brain" starts 21 of 31 characters into the line from 4 s to 8 s.
    expect(sentences[1]?.t).toBeCloseTo(4 + (4 * 21) / 31, 5)
    expect(sentences[1]?.line).toBe(1)
    expect(sentences[2]).toMatchObject({ t: 12, turn: true })
    expect(sentences[0]?.end).toBe(sentences[1]?.t)
  })

  it('cuts captions with no full stops at a line end once a sentence is long', () => {
    const plain = Array.from({ length: 12 }, (_, index) => ({
      t: index * 3,
      text: 'and so we keep talking without any punctuation at all'
    }))
    const sentences = toSentences(plain)
    expect(sentences.length).toBeGreaterThan(1)
    expect(sentences.every((s) => s.text.length < 300)).toBe(true)
  })
})

describe('toArticle', () => {
  it('starts a paragraph at a new speaker and a section at each chapter', () => {
    const sentences = toSentences(lines)
    const article = toArticle(
      sentences,
      [
        { start: 0, title: 'Intro' },
        { start: 14, title: 'Layers' }
      ],
      lines.length
    )
    expect(article.map((s) => s.chapter?.title)).toEqual(['Intro', 'Layers'])
    expect(article[0]?.paragraphs.map((p) => [p.from, p.to])).toEqual([
      [0, 2],
      [2, 3]
    ])
    // Each caption line lands in exactly one paragraph.
    const owned = article.flatMap((s) => s.paragraphs).map((p) => [p.lineFrom, p.lineTo])
    expect(owned).toEqual([
      [0, 3],
      [3, 4],
      [4, 5]
    ])
  })

  it('breaks long runs of one speaker into paragraphs', () => {
    const many = Array.from({ length: 12 }, (_, index) => ({
      t: index * 15,
      text: `Sentence number ${index} says something.`
    }))
    const article = toArticle(toSentences(many), [], many.length)
    expect(article).toHaveLength(1)
    expect(article[0]?.paragraphs.length).toBeGreaterThan(2)
  })
})

describe('finding sentences', () => {
  const sentences = toSentences(lines)

  it('finds the sentence being said and search hits', () => {
    expect(sentenceAt(sentences, -1)).toBe(-1)
    expect(sentenceAt(sentences, 9)).toBe(1)
    expect(searchSentences(sentences, 'BRAIN trouble')).toEqual([1])
  })

  it('puts a key point on the sentence sharing its words, within a run after its time', () => {
    const marks = keySentences(sentences, [{ t: 0, text: 'The brain has no trouble here' }])
    expect([...marks.keys()]).toEqual([1])
  })

  it('counts the characters said so far, cut at a word end', () => {
    const first = sentences[0]
    expect(first && saidChars(first, -1)).toBe(0)
    expect(first && saidChars(first, 100)).toBe(first?.text.length)
    const half = first ? saidChars(first, (first.t + first.end) / 2) : 0
    expect(first?.text[half]).toBe(' ')
  })
})
