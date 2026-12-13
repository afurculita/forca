import { describe, expect, it } from 'vitest'
import { asanaHtmlToMarkdown, markdownToAsanaHtml } from './asana-rich-text'

const markdown = [
  '# Login fails',
  'Users see **an error** and *nothing else* after ~~one~~ two tries with `a<b && c>d`.',
  'See [the log](https://example.com/a?b=1&c=2) for <u>details</u>.',
  '',
  '## Steps',
  '1. Open the app',
  '2. Sign in',
  '  - with SSO',
  '  - with a password',
  '3. Wait',
  '```',
  'if (a < b) { return "x" }',
  '```',
  '> It broke on Monday',
  '> and again today',
  '---',
  'Done.'
].join('\n')

describe('Asana rich text', () => {
  it('round-trips Markdown through Asana HTML', () => {
    expect(asanaHtmlToMarkdown(markdownToAsanaHtml(markdown))).toBe(markdown)
  })

  it('writes only escaped text and tags Asana accepts', () => {
    const html = markdownToAsanaHtml('<script>alert(1)</script> & [x](https://a.b/?q="1")')
    expect(html).toBe(
      '<body>&lt;script&gt;alert(1)&lt;/script&gt; &amp; <a href="https://a.b/?q=&quot;1&quot;">x</a></body>'
    )
  })

  it('reads Asana HTML with entities and line breaks', () => {
    expect(
      asanaHtmlToMarkdown('<body>Line one &amp; more\nLine <strong>two</strong>&#33;</body>')
    ).toBe('Line one & more\nLine **two**!')
  })
})
