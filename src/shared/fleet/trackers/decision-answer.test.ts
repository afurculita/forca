import { describe, expect, it } from 'vitest'
import { askingChat, decisionAnswerMessage, decisionChoices, optionAnswer } from './decision-answer'

describe('decisionChoices', () => {
  it('reads options written inside a sentence, and the recommended one', () => {
    const choices = decisionChoices(
      "Several chats share the checkout. Options: (1) keep building on main (today's rule); (2) each chat gets its own worktree; (3) main checkout for one chat, worktrees for the rest. Recommendation: (3)."
    )
    expect(choices.options).toEqual([
      { id: '1', text: "keep building on main (today's rule)" },
      { id: '2', text: 'each chat gets its own worktree' },
      { id: '3', text: 'main checkout for one chat, worktrees for the rest' }
    ])
    expect(choices.recommended).toBe('3')
    expect(optionAnswer(choices.options[2])).toBe(
      '(3) main checkout for one chat, worktrees for the rest'
    )
  })

  it('reads options written as a list', () => {
    const choices = decisionChoices(
      'Which icon?\n\n1. The orca\n2) A wave\n- **B:** unused\n\nI recommend 2.'
    )
    expect(choices.options.map((option) => option.id)).toEqual(['1', '2', 'b'])
    expect(choices.recommended).toBe('2')
  })

  it('finds no options in plain text', () => {
    expect(decisionChoices('Should we ship on Friday?')).toEqual({ options: [], recommended: null })
  })
})

describe('the answer', () => {
  it('goes to the chat that made the task, worded for it', () => {
    expect(askingChat({ planning: undefined })).toBeNull()
    const planning = {
      goalId: null,
      blockedReason: null,
      waitsOn: [],
      cameFrom: null,
      chats: ['latest', 'first'],
      blocked: false
    }
    expect(askingChat({ planning })).toBe('first')
    expect(decisionAnswerMessage({ key: 'LOCAL-9', title: 'Decide: icon?' }, ' The orca ')).toBe(
      'Answer to LOCAL-9 (Decide: icon?):\nThe orca\n\nIt is saved as a comment and LOCAL-9 is marked done. Carry on with this answer.'
    )
  })
})
