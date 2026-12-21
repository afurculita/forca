import { describe, expect, it } from 'vitest'
import {
  buildNextStepsPrompt,
  combinedNextSteps,
  listedNextSteps,
  parseNextStepsReply,
  readNextStepActions,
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
    expect(
      replyMayOfferNextSteps(
        'The change isn’t committed yet. If you want, I can commit just my two files.'
      )
    ).toBe(true)
    expect(replyMayOfferNextSteps('The old card stays open. Tell me if you want it fixed.')).toBe(
      true
    )
  })

  it('skips a reply that just reports, even with words like next or commit', () => {
    expect(replyMayOfferNextSteps('The file now uses tabs. All 12 tests pass.')).toBe(false)
    expect(
      replyMayOfferNextSteps('I added the next button and a commit hook. All tests pass.')
    ).toBe(false)
  })

  it('looks only at the end of the reply', () => {
    expect(replyMayOfferNextSteps(`Do you want this? ${'Plain report. '.repeat(40)}`)).toBe(false)
  })
})

describe('listedNextSteps', () => {
  it('reads a numbered list of options at the end, with no model', () => {
    expect(
      listedNextSteps(
        'Two ways to fix it.\n\nWhich do you want:\n1. Keep the **old** card\n2. Close it on leave'
      )
    ).toEqual([{ text: 'Option 1: Keep the old card' }, { text: 'Option 2: Close it on leave' }])
  })

  it('takes a question after the list as its lead', () => {
    expect(
      listedNextSteps('Options:\na) Use a worktree\nb) Use the main checkout\nWhich one?')
    ).toEqual([{ text: 'Option A: Use a worktree' }, { text: 'Option B: Use the main checkout' }])
  })

  it('skips a list that only sums up the work', () => {
    expect(listedNextSteps('What I changed:\n1. Added a cache\n2. Fixed the label')).toBeNull()
    expect(listedNextSteps('Which one:\n1. A\n3. B')).toBeNull()
    expect(listedNextSteps('Which one:\n1. A')).toBeNull()
    expect(listedNextSteps('Which one:\n1. A\n2. B\n\nAll tests pass.')).toBeNull()
  })
})

describe('combinedNextSteps', () => {
  it('sends one text as it is, several as a numbered list', () => {
    expect(combinedNextSteps(['Commit the changes'])).toBe('Commit the changes')
    expect(combinedNextSteps(['Commit the changes', 'Fix the stacked hover cards'])).toBe(
      'Do these, in order:\n1. Commit the changes\n2. Fix the stacked hover cards'
    )
  })
})

describe('buildNextStepsPrompt', () => {
  it('asks for a commit button when work is left uncommitted', () => {
    expect(buildNextStepsPrompt({ sessionId: 's', reply: 'r' })).toContain('Commit the changes')
  })

  it('says the button text is sent word for word', () => {
    expect(buildNextStepsPrompt({ sessionId: 's', reply: 'r' })).toContain('sent word for word')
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
  it('reads buttons from a JSON list, even with text around it', () => {
    const raw = 'Here:\n```json\n["Do step 5", "Rebuild the app"]\n```'
    expect(parseNextStepsReply(raw).actions).toEqual([
      { text: 'Do step 5' },
      { text: 'Rebuild the app' }
    ])
  })

  it('drops bad items, repeats, and keeps at most three', () => {
    const raw = JSON.stringify(['A', 'a', '', 7, 'B', 'C', 'D'])
    expect(parseNextStepsReply(raw).actions.map((action) => action.text)).toEqual(['A', 'B', 'C'])
  })

  it('gives no buttons for broken output', () => {
    expect(parseNextStepsReply('no json here').actions).toEqual([])
    expect(parseNextStepsReply('["A", ').actions).toEqual([])
  })
})

describe('readNextStepActions', () => {
  it('takes the label from an older host as the text', () => {
    expect(readNextStepActions([{ label: 'Commit', message: 'Commit these changes.' }])).toEqual([
      { text: 'Commit' }
    ])
  })
})
