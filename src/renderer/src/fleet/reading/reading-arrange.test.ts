// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import type { ReadingPlan } from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingArticle, ReadingBlock } from './reading-article'
import { arrangeReading, shapeToShow } from './reading-arrange'
import {
  READING_PLAN_CACHE_SIZE,
  cachedReadingPlan,
  hashText,
  keepReadingPlan,
  readingPlanKey,
  resetReadingPlanMemory
} from './reading-plan-cache'

function block(id: string, kind: ReadingBlock['kind'], text: string, level?: number): ReadingBlock {
  return { id, kind, text, top: 0, ...(level ? { level } : {}) }
}

const ARTICLE: ReadingArticle = {
  url: 'https://example.com/post',
  title: 'Post',
  byline: '',
  siteName: '',
  published: '',
  lang: 'en',
  dir: 'ltr',
  scrollY: 0,
  words: 100,
  blocks: [
    block('b0', 'para', 'Question'),
    block('b1', 'heading', 'Setup', 2),
    block('b2', 'para', '+1'),
    block('b3', 'para', 'Share this'),
    block('b4', 'para', '+1 me too'),
    block('b5', 'heading', 'Answer', 2),
    block('b6', 'para', 'The fix')
  ]
}

const PLAN: ReadingPlan = {
  shape: 'thread',
  summary: [{ text: 'Update the setting.', from: ['b6'] }],
  outline: [],
  lift: ['b6'],
  fold: [{ ids: ['b2', 'b4'], label: '2 +1 replies' }],
  hide: ['b3'],
  checklist: ['b0']
}

describe('arrangeReading', () => {
  it('draws the plain local view without the plan', () => {
    const plain = arrangeReading(ARTICLE, PLAN, 'plain')
    expect(plain.rows.map((row) => (row.kind === 'block' ? row.block.id : row.key))).toEqual(
      ARTICLE.blocks.map((item) => item.id)
    )
    expect(plain.summary).toEqual([])
    expect(plain.lifted).toEqual([])
  })

  it('lifts the answer, folds the +1s where the first one was, and hides clutter', () => {
    const thread = arrangeReading(ARTICLE, PLAN, 'thread')
    expect(thread.lifted.map((item) => item.id)).toEqual(['b6'])
    expect(thread.rows.map((row) => (row.kind === 'block' ? row.block.id : row.key))).toEqual([
      'b0',
      'b1',
      'fold-0',
      'b5'
    ])
    const fold = thread.rows[2]
    expect(fold?.kind === 'fold' ? fold.blocks.map((item) => item.id) : []).toEqual(['b2', 'b4'])
    expect(thread.summary).toHaveLength(1)
    // Check boxes are for how-tos only.
    expect(thread.rows.some((row) => row.kind === 'block' && row.check)).toBe(false)
  })

  it('keeps blocks in place for an article and outlines its headings when the plan has none', () => {
    const article = arrangeReading(ARTICLE, PLAN, 'article')
    expect(article.lifted).toEqual([])
    expect(article.outline.map((item) => item.id)).toEqual(['b1', 'b5'])
    expect(article.outlinePinned).toBe(false)
    const docs = arrangeReading(ARTICLE, null, 'docs')
    expect(docs.outlinePinned).toBe(true)
    expect(docs.copyCode).toBe(true)
    expect(docs.outline).toHaveLength(2)
  })

  it('checks off how-to steps and lifts what you need', () => {
    const howto = arrangeReading(ARTICLE, PLAN, 'howto')
    expect(howto.lifted.map((item) => item.id)).toEqual(['b6'])
    expect(howto.rows.find((row) => row.kind === 'block' && row.block.id === 'b0')).toMatchObject({
      check: true
    })
  })

  it('shows the shape picked by hand, else the plan, else plain', () => {
    expect(shapeToShow(null, undefined)).toBe('plain')
    expect(shapeToShow(PLAN, undefined)).toBe('thread')
    expect(shapeToShow(PLAN, 'docs')).toBe('docs')
  })
})

describe('reading plan cache', () => {
  beforeEach(() => {
    window.localStorage.clear()
    resetReadingPlanMemory()
  })

  it('keys by address and text, so changed text misses', () => {
    const key = readingPlanKey(ARTICLE)
    expect(key.startsWith('https://example.com/post#')).toBe(true)
    const changed = { ...ARTICLE, blocks: [...ARTICLE.blocks, block('b7', 'para', 'New')] }
    expect(readingPlanKey(changed)).not.toBe(key)
    expect(hashText('abc')).toBe(hashText('abc'))
    expect(hashText('abc')).not.toBe(hashText('abd'))
  })

  it('keeps plans across a restart and checks them again', () => {
    const key = readingPlanKey(ARTICLE)
    keepReadingPlan(key, PLAN)
    resetReadingPlanMemory()
    expect(cachedReadingPlan(key, ARTICLE)).toEqual(PLAN)
    // A plan whose blocks are gone loses its links.
    const fewer = { ...ARTICLE, blocks: ARTICLE.blocks.slice(0, 2) }
    expect(cachedReadingPlan(key, fewer)?.lift).toEqual([])
  })

  it('keeps only the last 200 pages', () => {
    for (let index = 0; index <= READING_PLAN_CACHE_SIZE; index++) {
      keepReadingPlan(`page-${index}`, PLAN)
    }
    resetReadingPlanMemory()
    expect(cachedReadingPlan('page-0', ARTICLE)).toBeNull()
    expect(cachedReadingPlan(`page-${READING_PLAN_CACHE_SIZE}`, ARTICLE)).toEqual(PLAN)
  })
})
