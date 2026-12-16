import { describe, expect, it } from 'vitest'
import { linkSectionMarks, sectionFromHref } from './tab-chat-section-links'

describe('section links in answers', () => {
  const headings = ['Early life', 'Work [notes]', 'Legacy']

  it('turns known marks into links and drops unknown ones', () => {
    expect(linkSectionMarks('She grew up in London [§1]. Fame came late [§9].', headings)).toBe(
      'She grew up in London [§ Early life](#forca-section-1). Fame came late.'
    )
    expect(linkSectionMarks('Notes [§ 2]', headings)).toBe(
      'Notes [§ Work \\[notes\\]](#forca-section-2)'
    )
    expect(linkSectionMarks('No marks here.', headings)).toBe('No marks here.')
    expect(linkSectionMarks('Gone [§1]', [])).toBe('Gone')
  })

  it('reads the section back from a link', () => {
    expect(sectionFromHref('#forca-section-3')).toBe(3)
    expect(sectionFromHref('#forca-section-x')).toBeNull()
    expect(sectionFromHref('https://example.com')).toBeNull()
    expect(sectionFromHref(undefined)).toBeNull()
  })
})
