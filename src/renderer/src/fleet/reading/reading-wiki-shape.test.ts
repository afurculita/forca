import { describe, expect, it } from 'vitest'
import type { ReadingArticle } from './reading-article'
import { arrangeReading, shapeToShow } from './reading-arrange'
import { readingContextText } from './reading-context-text'
import { readingPlanKey } from './reading-plan-cache'
import type { ReadingPlan } from '../../../../shared/fleet/reading/reading-plan'

const article: ReadingArticle = {
  url: 'https://en.wikipedia.org/wiki/Ada_Lovelace',
  title: 'Ada Lovelace',
  byline: '',
  siteName: 'Wikipedia',
  published: '',
  lang: 'en',
  dir: 'ltr',
  scrollY: 0,
  words: 40,
  blocks: [
    { id: 'b0', kind: 'para', text: 'Ada was a mathematician.', top: 0 },
    { id: 'b1', kind: 'heading', level: 2, text: 'Early life', top: 100 },
    { id: 'b2', kind: 'para', text: 'She was born in 1815.', top: 200 },
    { id: 'b3', kind: 'heading', level: 2, text: 'Work', top: 300 },
    { id: 'b4', kind: 'list', text: '', items: ['Notes', 'Program'], top: 400 }
  ],
  wiki: {
    site: 'Wikipedia',
    title: 'Ada Lovelace',
    description: 'English mathematician (1815–1852)',
    hatnotes: [],
    facts: {
      image: '',
      caption: '',
      rows: [
        { kind: 'head', label: 'Personal', value: '' },
        { kind: 'row', label: 'Born', value: '10 December 1815' }
      ]
    },
    notes: new Map(),
    simpleUrl: '',
    langs: [],
    place: null
  }
}

const plan: ReadingPlan = {
  shape: 'wiki',
  summary: [{ text: 'A mathematician.', from: ['b0'] }],
  outline: [],
  lift: [],
  fold: [],
  hide: [],
  checklist: [],
  questions: [{ q: 'When was she born?', a: 'In 1815.', from: ['b2'] }],
  timeline: [{ date: '1815', from: 'b2' }]
}

describe('the wiki shape (fleet/plans/wikipedia.md, step 2)', () => {
  it('is the shape of a wiki article before and after the plan, unless picked by hand', () => {
    expect(shapeToShow(null, undefined, article)).toBe('wiki')
    expect(shapeToShow({ ...plan, shape: 'news' }, undefined, article)).toBe('wiki')
    expect(shapeToShow(plan, 'plain', article)).toBe('plain')
  })

  it('draws the questions and the timeline on top, and keeps all the text', () => {
    const arranged = arrangeReading(article, plan, 'wiki')
    expect(arranged.top).toEqual({
      kind: 'wiki',
      questions: plan.questions,
      timeline: [{ date: '1815', from: 'b2', source: 'She was born in 1815.' }]
    })
    expect(arranged.summary).toEqual(plan.summary)
    expect(arranged.outlinePinned).toBe(true)
    expect(arranged.outline.map((item) => item.label)).toEqual(['Early life', 'Work'])
    expect(arranged.rows).toHaveLength(article.blocks.length)
    expect(arrangeReading(article, null, 'wiki').top).toBeNull()
  })

  it('keeps wiki plans apart from plans made before the wiki shape', () => {
    expect(readingPlanKey(article)).toMatch(/#wiki$/)
    expect(readingPlanKey({ ...article, wiki: undefined })).not.toMatch(/#wiki$/)
  })

  it('gives the chat the clean article with the description and facts first', () => {
    expect(readingContextText(article)).toBe(
      [
        '# Ada Lovelace',
        'English mathematician (1815–1852)',
        '',
        'Facts:',
        '- Born: 10 December 1815',
        '',
        'Ada was a mathematician.',
        '',
        '## Early life [§1]',
        'She was born in 1815.',
        '',
        '## Work [§2]',
        '- Notes',
        '- Program'
      ].join('\n')
    )
  })
})
