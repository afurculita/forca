import { describe, expect, it } from 'vitest'
import type { AgentSessionConversationOutline } from '../../../shared/agent-session/view/messages/agent-session-conversation-outline'
import { sessionRecapBackground } from './session-recap-background'

function outline(previews: string[]): AgentSessionConversationOutline {
  return {
    sessionId: 's',
    humanMessagesOnly: true,
    cursor: { sequence: previews.length } as AgentSessionConversationOutline['cursor'],
    entries: previews.map((preview, index) => ({
      itemId: `m${index}`,
      sequence: index,
      preview,
      imageCount: 0
    })),
    omittedEntries: 0
  }
}

describe('sessionRecapBackground', () => {
  it('gives the saved goal, open problems and the first and latest user messages', () => {
    const text = sessionRecapBackground(
      {
        headline: 'Half done',
        goal: 'Pages open in the right space',
        done: [],
        problems: ['Parent id is lost on reload; still open'],
        now: null,
        needsYou: null,
        model: 'haiku',
        at: 0,
        cursor: null
      },
      outline(['first ask', 'm2', 'm3', 'm4', 'm5', 'm6', 'latest'])
    )
    expect(text.split('\n')).toEqual([
      'Saved recap: Half done',
      'Goal: Pages open in the right space',
      'Problem: Parent id is lost on reload; still open',
      'USER: first ask',
      '[…earlier messages left out]',
      'USER: m4',
      'USER: m5',
      'USER: m6',
      'USER: latest'
    ])
  })

  it('is empty with nothing saved and no messages', () => {
    expect(sessionRecapBackground(undefined, null)).toBe('')
  })
})
