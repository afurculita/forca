import { describe, expect, it } from 'vitest'
import type { ReadingBlock } from './reading-article'
import { LEAD_SECTION, wikiSections } from './reading-wiki-sections'

const long = (word: string): string => Array(60).fill(word).join(' ')
let top = 0
const para = (text: string): ReadingBlock => ({ id: `b${top}`, kind: 'para', text, top: top++ })
const heading = (text: string, level = 2): ReadingBlock => ({
  id: `b${top}`,
  kind: 'heading',
  level,
  text,
  top: top++
})

describe('wikiSections', () => {
  it('finds the lead and each long section, with sub-sections inside their parent', () => {
    top = 0
    const blocks = [
      para(`${long('Lead')}[1]`),
      heading('Early life'),
      para(long('Early')),
      heading('Childhood', 3),
      para(long('Child')),
      heading('Short'),
      para('Too short to simplify.'),
      heading('Deep detail', 4),
      para(long('Deep'))
    ]
    const sections = wikiSections(blocks)
    expect([...sections.keys()]).toEqual([LEAD_SECTION, 'b1', 'b3', 'b5'])
    expect(sections.get(LEAD_SECTION)?.text).not.toContain('[1]')
    expect(sections.get('b1')?.heading).toBe('Early life')
    expect(sections.get('b1')?.text).toContain('Childhood')
    expect(sections.get('b1')?.text).toContain('Child Child')
    expect(sections.get('b1')?.text).not.toContain('Too short')
    // A level 4 heading is part of its section, not a section of its own.
    expect(sections.get('b5')?.text).toContain('Deep Deep')
    expect(sections.has('b7')).toBe(false)
  })

  it('has no lead when the article starts with a heading', () => {
    top = 0
    expect(wikiSections([heading('Only'), para(long('Body'))]).has(LEAD_SECTION)).toBe(false)
  })
})
