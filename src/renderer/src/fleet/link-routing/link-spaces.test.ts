import { describe, expect, it } from 'vitest'
import { spaceNamedIn, spaceNamedInTexts } from './link-spaces'

const spaces = [
  { id: 'pay', name: 'Payments' },
  { id: 'pay-api', name: 'Payments API' },
  { id: 'ui', name: 'UI' },
  { id: 'web', name: 'Website' }
]

describe('the space a meeting names (link routing step 7)', () => {
  it('picks the longest whole-word name in the title, else in the notes', () => {
    expect(spaceNamedIn({ title: 'Payments API review', description: '' }, spaces)).toEqual({
      space: { id: 'pay-api', name: 'Payments API' },
      clear: true
    })
    expect(
      spaceNamedIn({ title: 'Weekly sync', description: 'About the website' }, spaces)?.space.id
    ).toBe('web')
  })

  it('ignores parts of words and names under 3 letters', () => {
    expect(spaceNamedIn({ title: 'Prepayments chat', description: '' }, spaces)).toBeNull()
    expect(spaceNamedIn({ title: 'UI polish', description: '' }, spaces)).toBeNull()
  })

  it('is not clear when two spaces are named, or the name is short', () => {
    const more = [...spaces, { id: 'ops', name: 'Ops' }]
    expect(spaceNamedIn({ title: 'Payments and Website', description: '' }, more)).toEqual({
      space: { id: 'pay', name: 'Payments' },
      clear: false
    })
    expect(spaceNamedIn({ title: 'Ops standup', description: '' }, more)?.clear).toBe(false)
  })
})

describe('a space named in a link (link-routing-next.md, step 7)', () => {
  it('reads the channel first, then the page title, then the address', () => {
    expect(spaceNamedInTexts([null, 'Website copy', 'linear.app/payments'], spaces)).toEqual({
      space: { id: 'web', name: 'Website' },
      clear: true
    })
    expect(spaceNamedInTexts([null, null, 'linear.app/acme/payments/x'], spaces)?.space.id).toBe(
      'pay'
    )
    expect(spaceNamedInTexts(['general', 'Home', 'example.com/'], spaces)).toBeNull()
  })
})
