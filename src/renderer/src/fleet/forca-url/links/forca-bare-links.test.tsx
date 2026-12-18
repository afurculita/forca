// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import CommentMarkdown from '@/components/comment-markdown/CommentMarkdown'

afterEach(cleanup)

function hrefs(content: string): (string | null)[] {
  const { container } = render(<CommentMarkdown content={content} variant="document" />)
  return [...container.querySelectorAll('a')].map((anchor) => anchor.getAttribute('href'))
}

describe('forca:// links in rendered Markdown', () => {
  it('links bare addresses and keeps Markdown links', () => {
    expect(hrefs('Open forca://tasks/FOR-12 or [Settings](forca://settings/appearance).')).toEqual([
      'forca://tasks/FOR-12',
      'forca://settings/appearance'
    ])
  })

  it('leaves code and unknown places as text', () => {
    expect(hrefs('`forca://tasks` and forca://nowhere')).toEqual([])
  })

  it('still links web addresses as before', () => {
    expect(hrefs('See https://example.com and forca://links')).toEqual([
      'https://example.com',
      'forca://links'
    ])
  })
})
