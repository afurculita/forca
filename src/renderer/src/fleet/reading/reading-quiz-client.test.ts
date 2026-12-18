import { describe, expect, it } from 'vitest'
import type { ReadingBlock } from './reading-article'
import { quizSections } from './reading-quiz-client'

const block = (
  id: string,
  kind: ReadingBlock['kind'],
  text: string,
  level?: number
): ReadingBlock => {
  const made: ReadingBlock = { id, kind, text, top: 0 }
  return level ? { ...made, level } : made
}

describe('quizSections', () => {
  it('splits the article at top-level headings and keeps subsections inside', () => {
    const sections = quizSections([
      block('b0', 'para', 'Lead text.'),
      block('b1', 'heading', 'Life', 2),
      block('b2', 'para', 'Born in 1815.'),
      block('b3', 'heading', 'Childhood', 3),
      block('b4', 'para', 'She was often ill.'),
      block('b5', 'heading', 'Legacy', 2),
      block('b6', 'para', 'Remembered today.')
    ])
    expect(sections.map((section) => [section.id, section.heading])).toEqual([
      ['lead', ''],
      ['b1', 'Life'],
      ['b5', 'Legacy']
    ])
    expect(sections[1].text).toContain('Childhood')
    expect(sections[1].text).toContain('She was often ill.')
  })

  it('leaves out an empty lead', () => {
    const sections = quizSections([block('b1', 'heading', 'Life', 2), block('b2', 'para', 'Text.')])
    expect(sections.map((section) => section.id)).toEqual(['b1'])
  })
})
