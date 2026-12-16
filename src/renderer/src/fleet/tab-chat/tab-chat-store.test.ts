import { describe, expect, it } from 'vitest'
import { parseTabChatPrefs } from './tab-chat-store'

describe('parseTabChatPrefs', () => {
  it('moves the old quick model into the saved choice', () => {
    const prefs = parseTabChatPrefs({ layout: 'sheet', model: 'opus', risky: ['npm publish', 3] })
    expect(prefs.layout).toBe('sheet')
    expect(prefs.choice).toMatchObject({ agent: 'claude', model: 'opus', fast: false })
    expect(prefs.risky).toEqual(['npm publish'])
    expect(prefs).not.toHaveProperty('model')
  })

  it('reads a saved choice back as it was written', () => {
    const choice = {
      agent: 'claude',
      model: 'sonnet',
      effort: 'high',
      fast: true,
      ultracode: true,
      modelLabel: 'Sonnet 5',
      effortLabel: 'High'
    }
    expect(parseTabChatPrefs(JSON.parse(JSON.stringify({ choice }))).choice).toEqual(choice)
  })

  it('falls back to Claude Haiku on nothing saved', () => {
    expect(parseTabChatPrefs(null).choice).toMatchObject({ agent: 'claude', model: 'haiku' })
  })
})
