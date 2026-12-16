import { describe, expect, it } from 'vitest'
import type { ReadingPlan } from '../../../../shared/fleet/reading/reading-plan'
import { toReadingArticle, type ReadingArticle } from './reading-article'
import { arrangeReading, shapeToShow } from './reading-arrange'
import { arrangeThread, opensByDefault, threadPath, threadTree } from './reading-thread'

const comment = (depth: number, author: string, top: number) => ({
  kind: 'comment',
  depth,
  author,
  age: '1h',
  op: author === 'op',
  parts: [{ kind: 'para', text: `Text by ${author}.` }],
  top
})

function thread(): ReadingArticle {
  const article = toReadingArticle({
    url: 'https://news.example/item?id=1',
    title: 'Ask: how?',
    byline: 'op',
    thread: { site: 'Hacker News', linkUrl: '', score: 5, count: 6 },
    blocks: [
      { kind: 'para', text: 'The question.', top: 10 },
      comment(0, 'a', 100),
      comment(1, 'op', 200),
      comment(2, 'b', 300),
      comment(3, 'c', 400),
      // A jump of two levels hangs under the comment before it.
      comment(5, 'd', 500),
      comment(0, 'e', 600)
    ]
  })
  if (!article) {
    throw new Error('no article')
  }
  return article
}

const plan = (over: Partial<ReadingPlan>): ReadingPlan => ({
  shape: 'thread',
  summary: [],
  outline: [],
  lift: [],
  fold: [],
  hide: [],
  checklist: [],
  ...over
})

describe('threadTree', () => {
  it('nests comments by depth and counts every reply below', () => {
    const article = thread()
    const ids = article.blocks.map((block) => block.id)
    expect(article.blocks.map((block) => block.comment?.depth ?? -1)).toEqual([
      -1, 0, 1, 2, 3, 4, 0
    ])
    const tree = threadTree(article.blocks.filter((block) => block.comment))
    expect(tree.map((node) => [node.block.id, node.replies])).toEqual([
      [ids[1], 4],
      [ids[6], 0]
    ])
    expect(tree[0]?.children[0]?.children[0]?.children[0]?.children[0]?.block.id).toBe(ids[5])
  })

  it('opens two levels of replies, and the path to the comment the page showed', () => {
    const article = thread()
    const tree = threadTree(article.blocks.filter((block) => block.comment))
    const reveal = threadPath(article.blocks, article.blocks[5]?.id)
    expect([...reveal].sort()).toEqual(['b1', 'b2', 'b3', 'b4', 'b5'])
    const levels = [tree[0], tree[0]?.children[0], tree[0]?.children[0]?.children[0]]
    expect(levels.map((node) => node && opensByDefault(node, new Set()))).toEqual([
      true,
      true,
      false
    ])
    expect(levels.map((node) => node && opensByDefault(node, reveal))).toEqual([true, true, true])
  })
})

describe('arrangeThread', () => {
  it('lifts only comments, folds low-value ones and keeps the post on top', () => {
    const article = thread()
    const arranged = arrangeThread(
      article,
      plan({
        lift: ['b0', 'b2'],
        fold: [{ ids: ['b4'], label: '1 joke' }],
        hide: ['b6'],
        outline: [{ id: 'b1', label: 'Short answer' }]
      }),
      'thread'
    )
    expect(arranged.post.map((block) => block.id)).toEqual(['b0'])
    expect(arranged.lifted.map((block) => block.id)).toEqual(['b2'])
    expect(arranged.folded.get('b4')).toBe('1 joke')
    // A hidden comment folds instead, so its replies keep their parent.
    expect(arranged.folded.get('b6')).toBe('')
    expect(arranged.tree).toHaveLength(2)
    expect(arranged.outline).toEqual([{ id: 'b1', label: 'Short answer' }])
  })

  it('shows a thread at once, before any plan, and plain drops the plan', () => {
    const article = thread()
    expect(shapeToShow(null, undefined, article)).toBe('thread')
    expect(shapeToShow(plan({ shape: 'article' }), undefined, article)).toBe('thread')
    expect(shapeToShow(null, 'article', article)).toBe('article')
    const plain = arrangeThread(article, plan({ lift: ['b2'] }), 'plain')
    expect(plain.lifted).toEqual([])
    // Other shapes list the comments as blocks.
    expect(arrangeReading(article, null, 'article').rows).toHaveLength(7)
  })
})
