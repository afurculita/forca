import { describe, expect, it } from 'vitest'
import { buildLinkHaikuPrompt, parseLinkHaikuReply } from './link-haiku-prompt'

const spaces = [
  { id: 's-pay', name: 'Payments' },
  { id: 's-web', name: 'Website' }
]

describe('ask Haiku about an unsure link (link routing step 7)', () => {
  it('sends only the address, the title and the numbered space names', () => {
    const prompt = buildLinkHaikuPrompt({
      url: 'https://acme.test/invoices',
      title: 'Invoices',
      spaces
    })
    expect(prompt).toContain('1. Payments')
    expect(prompt).toContain('2. Website')
    expect(prompt).toContain('Link: https://acme.test/invoices')
    expect(prompt).toContain('Page title: Invoices')
    expect(buildLinkHaikuPrompt({ url: 'https://a.test', title: null, spaces })).toContain(
      'Page title: (unknown)'
    )
  })

  it('reads a number as that space, and anything else as not sure', () => {
    expect(parseLinkHaikuReply('2', spaces)).toEqual({ spaceId: 's-web' })
    expect(parseLinkHaikuReply('Project 1.', spaces)).toEqual({ spaceId: 's-pay' })
    expect(parseLinkHaikuReply('NOT SURE', spaces)).toEqual({ spaceId: null })
    expect(parseLinkHaikuReply('3', spaces)).toEqual({ spaceId: null })
    expect(parseLinkHaikuReply('', spaces)).toEqual({ spaceId: null })
    expect(parseLinkHaikuReply('maybe Payments', spaces)).toEqual({ spaceId: null })
  })
})
