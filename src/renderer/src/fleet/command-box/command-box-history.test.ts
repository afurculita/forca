import { describe, expect, it } from 'vitest'
import {
  commandBoxHistory,
  commandBoxSuggestion,
  rememberCommandBoxMessage
} from './command-box-history'

const past = ['fix the failing link-routing e2e test', 'why does ⌘T open the menu twice?']

describe('the grey suggestion', () => {
  it('finishes a sent message from its start, any case', () => {
    expect(commandBoxSuggestion('fix the', past)).toBe(past[0])
    expect(commandBoxSuggestion('WHY does', past)).toBe(past[1])
  })

  it('needs three letters, and suggests nothing for a sigil, a pill or a second line', () => {
    expect(commandBoxSuggestion('fi', past)).toBeNull()
    expect(commandBoxSuggestion('/fix', ['/fix it'])).toBeNull()
    expect(commandBoxSuggestion('fix the', past, 1)).toBeNull()
    expect(commandBoxSuggestion('fix the\nand', past)).toBeNull()
  })

  it('suggests nothing once the message is typed in full', () => {
    expect(commandBoxSuggestion(past[0], past)).toBeNull()
  })
})

describe('the box history', () => {
  it('keeps sent messages newest first, once each, one line only', () => {
    rememberCommandBoxMessage('first message')
    rememberCommandBoxMessage('second message')
    rememberCommandBoxMessage('first message')
    rememberCommandBoxMessage('two\nlines')
    expect(commandBoxHistory().slice(0, 2)).toEqual(['first message', 'second message'])
    expect(commandBoxHistory()).not.toContain('two\nlines')
  })
})
