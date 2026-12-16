import { describe, expect, it } from 'vitest'
import {
  buildNextStepsPrompt,
  parseNextStepsReply,
  replyMayOfferNextSteps
} from './next-steps-prompt'

describe('replyMayOfferNextSteps', () => {
  it('finds next steps and questions at the end of a reply', () => {
    expect(
      replyMayOfferNextSteps(
        'Done.\n\nNext up is step 5, splitting the right side of a room. Steps 6 and 7 wait on it.'
      )
    ).toBe(true)
    expect(replyMayOfferNextSteps('All tests pass. Want me to push it?')).toBe(true)
    expect(replyMayOfferNextSteps('All tests pass. The work is not committed yet.')).toBe(true)
  })

  it('skips a reply that just reports', () => {
    expect(replyMayOfferNextSteps('The file now uses tabs. All 12 tests pass.')).toBe(false)
  })
})

describe('buildNextStepsPrompt', () => {
  it('asks for a commit button when work is left uncommitted', () => {
    expect(buildNextStepsPrompt({ sessionId: 's', reply: 'r' })).toContain('Commit the changes')
  })

  it('includes the ask only when given', () => {
    expect(buildNextStepsPrompt({ sessionId: 's', reply: 'r' })).not.toContain(
      'What the developer asked'
    )
    expect(buildNextStepsPrompt({ sessionId: 's', reply: 'r', ask: 'a' })).toContain(
      'What the developer asked'
    )
  })
})

describe('parseNextStepsReply', () => {
  it('reads buttons from JSON, even with text around it', () => {
    const raw =
      'Here:\n```json\n[{"label":"Do step 5","message":"Go ahead with step 5."},{"label":"Rebuild the app","message":"Rebuild Forca."}]\n```'
    expect(parseNextStepsReply(raw).actions).toEqual([
      { label: 'Do step 5', message: 'Go ahead with step 5.' },
      { label: 'Rebuild the app', message: 'Rebuild Forca.' }
    ])
  })

  it('drops bad items, repeats, and keeps at most three', () => {
    const raw = JSON.stringify([
      { label: 'A', message: 'a' },
      { label: 'a', message: 'again' },
      { label: '', message: 'x' },
      'nope',
      { label: 'B', message: 'b' },
      { label: 'C', message: 'c' },
      { label: 'D', message: 'd' }
    ])
    expect(parseNextStepsReply(raw).actions.map((action) => action.label)).toEqual(['A', 'B', 'C'])
  })

  it('gives no buttons for broken output', () => {
    expect(parseNextStepsReply('no json here').actions).toEqual([])
    expect(parseNextStepsReply('[{"label": ').actions).toEqual([])
  })
})
