import { describe, expect, it } from 'vitest'
import { quickActionsFor } from './hud-quick-actions'

describe('quickActionsFor', () => {
  it('offers page actions, with Explain the selection only when there is one', () => {
    expect(quickActionsFor('page', false).map((action) => action.id)).toEqual([
      'summarize',
      'key-facts',
      'translate'
    ])
    expect(quickActionsFor('page', true).map((action) => action.id)).toContain('explain-selection')
  })

  it('has its own actions for terminals and changes', () => {
    expect(quickActionsFor('terminal', true).map((action) => action.id)).toEqual([
      'last-error',
      'what-happened',
      'next-command'
    ])
    expect(quickActionsFor('diff', false).map((action) => action.id)).toEqual([
      'review',
      'commit-message'
    ])
  })
})
