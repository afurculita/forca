import { describe, expect, it } from 'vitest'
import {
  countWords,
  publishedLabel,
  siteLabel,
  splitLinkedText,
  toReadingArticle,
  webLink
} from './reading-article'

const para = (text: string, top = 0) => ({ kind: 'para', text, top })

describe('toReadingArticle', () => {
  it('keeps checked blocks and gives them ids in order', () => {
    const article = toReadingArticle({
      url: 'https://example.com/post',
      title: 'A post',
      blocks: [
        { kind: 'heading', level: 2, text: ' Intro ', top: 10 },
        para('First   paragraph.', 40),
        { kind: 'list', ordered: true, items: ['one', ' ', 'two'], text: '', top: 90 },
        { kind: 'code', text: 'let a = 1\n  b\n\n', top: 120 },
        {
          kind: 'table',
          rows: [
            ['a', 'b'],
            ['', '']
          ],
          text: '',
          top: 200
        }
      ]
    })
    expect(article?.blocks.map((block) => [block.id, block.kind])).toEqual([
      ['b0', 'heading'],
      ['b1', 'para'],
      ['b2', 'list'],
      ['b3', 'code'],
      ['b4', 'table']
    ])
    expect(article?.blocks[0]?.text).toBe('Intro')
    expect(article?.blocks[1]?.text).toBe('First paragraph.')
    expect(article?.blocks[2]?.items).toEqual(['one', 'two'])
    expect(article?.blocks[3]?.text).toBe('let a = 1\n  b')
    expect(article?.blocks[4]?.rows).toEqual([['a', 'b']])
  })

  it('drops unknown kinds, empty blocks and a first heading that repeats the title', () => {
    const article = toReadingArticle({
      title: 'Same Title',
      blocks: [
        { kind: 'heading', level: 1, text: 'same title', top: 0 },
        { kind: 'script', text: 'alert(1)', top: 5 },
        para('   ', 6),
        para('Body', 7)
      ]
    })
    expect(article?.blocks.map((block) => block.text)).toEqual(['Body'])
  })

  it('keeps only http and https links and images', () => {
    const article = toReadingArticle({
      blocks: [
        {
          kind: 'para',
          text: 'Go here or there',
          links: [
            { text: 'here', href: 'https://a.test/x' },
            { text: 'there', href: 'javascript:alert(1)' },
            { text: 'x', href: 'file:///etc/passwd' }
          ],
          top: 0
        },
        { kind: 'figure', src: 'data:image/png;base64,AA', text: '', top: 10 },
        { kind: 'figure', src: 'http://a.test/i.png', text: 'Cat', top: 20 }
      ]
    })
    expect(article?.blocks[0]?.links).toEqual([{ text: 'here', href: 'https://a.test/x' }])
    expect(article?.blocks.map((block) => block.kind)).toEqual(['para', 'figure'])
    expect(article?.blocks[1]?.src).toBe('http://a.test/i.png')
  })

  it('fills a missing top from the block before it', () => {
    const article = toReadingArticle({ blocks: [para('a', 100), { kind: 'para', text: 'b' }] })
    expect(article?.blocks.map((block) => block.top)).toEqual([100, 100])
  })

  it('is null when the page sent nothing to read', () => {
    expect(toReadingArticle(null)).toBeNull()
    expect(toReadingArticle({ blocks: 'x' })).toBeNull()
    expect(toReadingArticle({ blocks: [{ kind: 'heading', text: 'Only a heading' }] })).toBeNull()
  })

  it('counts words across paragraphs, lists and tables', () => {
    const article = toReadingArticle({
      blocks: [
        para('one two three'),
        { kind: 'list', items: ['four five'], text: '' },
        { kind: 'table', rows: [['six', 'seven']], text: '' }
      ]
    })
    expect(article?.words).toBe(7)
  })
})

describe('helpers', () => {
  it('counts words with apostrophes and numbers', () => {
    expect(countWords("It's 2026 — don't panic.")).toBe(4)
    expect(countWords('')).toBe(0)
  })

  it('accepts only web links', () => {
    expect(webLink('https://a.test/')).toBe('https://a.test/')
    expect(webLink('mailto:a@b.c')).toBeNull()
    expect(webLink('not a url')).toBeNull()
  })

  it('names the site, or its host without www', () => {
    expect(siteLabel({ siteName: 'The Paper', url: 'https://x.test' })).toBe('The Paper')
    expect(siteLabel({ siteName: '', url: 'https://www.news.test/a' })).toBe('news.test')
    expect(siteLabel({ siteName: '', url: '' })).toBe('')
  })

  it('shows a readable date only', () => {
    expect(publishedLabel('2026-03-04T10:00:00Z', 'en-US')).toBe('Mar 4, 2026')
    expect(publishedLabel('yesterday', 'en-US')).toBe('')
  })

  it('cuts text into plain and link runs in order', () => {
    expect(
      splitLinkedText('Read the docs and the blog.', [
        { text: 'docs', href: 'https://d.test/' },
        { text: 'missing', href: 'https://m.test/' },
        { text: 'blog', href: 'https://b.test/' }
      ])
    ).toEqual([
      { text: 'Read the ' },
      { text: 'docs', href: 'https://d.test/' },
      { text: ' and the ' },
      { text: 'blog', href: 'https://b.test/' },
      { text: '.' }
    ])
  })
})
