import { describe, expect, it, vi } from 'vitest'

const navigate = vi.fn(async (_url: string) => ({ kind: 'opened' }))
vi.mock('../navigate-forca-url', () => ({ navigateForcaUrl: navigate }))

const { keepsForcaHref, openForcaLinkClick } = await import('./forca-markdown-link')
const { commentMarkdownUrlTransform } =
  await import('@/components/comment-markdown/comment-markdown-sanitize')

const anchor = { type: 'element' as const, tagName: 'a', properties: {}, children: [] }

describe('forca:// links in Markdown', () => {
  it('keeps hrefs that name a place, drops the rest as before', () => {
    expect(keepsForcaHref('forca://tasks/FOR-12')).toBe(true)
    expect(keepsForcaHref('forca://nowhere')).toBe(false)
    expect(keepsForcaHref('https://example.com')).toBe(false)
    expect(commentMarkdownUrlTransform('forca://settings/appearance', 'href', anchor)).toBe(
      'forca://settings/appearance'
    )
    expect(commentMarkdownUrlTransform('forca://nowhere', 'href', anchor)).toBe('')
    expect(commentMarkdownUrlTransform('javascript:alert(1)', 'href', anchor)).toBe('')
  })

  it('sends a clicked forca:// link to the router, and leaves other links alone', async () => {
    const event = { preventDefault: vi.fn() }
    expect(openForcaLinkClick(event, 'forca://links')).toBe(true)
    expect(event.preventDefault).toHaveBeenCalled()
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith('forca://links'))
    const other = { preventDefault: vi.fn() }
    expect(openForcaLinkClick(other, 'https://example.com')).toBe(false)
    expect(openForcaLinkClick(other, undefined)).toBe(false)
    expect(other.preventDefault).not.toHaveBeenCalled()
  })
})
