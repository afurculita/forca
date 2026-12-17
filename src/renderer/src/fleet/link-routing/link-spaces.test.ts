import { describe, expect, it } from 'vitest'
import { spaceNamedIn } from './link-spaces'

const spaces = [
  { id: 'pay', name: 'Payments' },
  { id: 'pay-api', name: 'Payments API' },
  { id: 'ui', name: 'UI' },
  { id: 'web', name: 'Website' }
]

describe('the space a meeting names (link routing step 7)', () => {
  it('picks the longest whole-word name in the title, else in the notes', () => {
    expect(spaceNamedIn({ title: 'Payments API review', description: '' }, spaces)?.id).toBe(
      'pay-api'
    )
    expect(
      spaceNamedIn({ title: 'Weekly sync', description: 'About the website' }, spaces)?.id
    ).toBe('web')
  })

  it('ignores parts of words and names under 3 letters', () => {
    expect(spaceNamedIn({ title: 'Prepayments chat', description: '' }, spaces)).toBeNull()
    expect(spaceNamedIn({ title: 'UI polish', description: '' }, spaces)).toBeNull()
  })
})
