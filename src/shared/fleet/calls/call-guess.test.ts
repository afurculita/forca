import { describe, expect, it } from 'vitest'
import { guessCallProject, type CallGuessProject } from './call-guess'

const forca: CallGuessProject = {
  id: 'r1',
  names: ['forca'],
  words: ['relay'],
  domains: ['fork.works'],
  prefixes: ['FOR']
}
const vauly: CallGuessProject = {
  id: 'r2',
  names: ['vauly'],
  words: ['invoice'],
  domains: [],
  prefixes: ['VAU']
}

describe('guessCallProject', () => {
  it('picks the project whose task keys, words and guests the call names', () => {
    const guess = guessCallProject(
      {
        title: 'Slack meeting',
        text: 'FOR 450 is blocked. The relay keeps dropping.\nAlso for-12 is done.',
        event: { title: 'Weekly', attendeeEmails: ['dan@fork.works'] }
      },
      [forca, vauly]
    )
    expect(guess?.owner).toBe('r1')
    expect(guess?.reasons).toEqual([
      '"relay" said once',
      'mentions FOR-450, FOR-12',
      'guests from fork.works'
    ])
  })

  it('gives no guess on a near tie or a word inside another word', () => {
    expect(
      guessCallProject(
        { title: 'Sync', text: 'relay relay relay invoice invoice invoice', event: null },
        [forca, vauly]
      )
    ).toBeNull()
    expect(
      guessCallProject({ title: 'Sync', text: 'relaying relays forcast', event: null }, [forca])
    ).toBeNull()
    expect(
      guessCallProject({ title: 'Sync', text: 'Pay for 30 days, then for 12 more.', event: null }, [
        forca
      ])
    ).toBeNull()
  })
})
