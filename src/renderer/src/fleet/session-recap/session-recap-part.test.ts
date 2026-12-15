import { describe, expect, it } from 'vitest'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import { SESSION_RECAP_CHAT_PRESENTATION } from '../../../../shared/fleet/session-recap/session-recap-chat-row'
import { messagesSinceLastRecap, sessionRecapPart } from './session-recap-part'

const msg = (id: string, role: NativeChatMessage['role'], text = id): NativeChatMessage => ({
  id,
  role,
  blocks: [{ type: 'text', text }],
  timestamp: null,
  source: 'transcript'
})

const recapRow = (id: string): NativeChatMessage => ({
  id,
  role: 'system',
  blocks: [
    { type: 'text', text: 'Recap since you left', presentation: SESSION_RECAP_CHAT_PRESENTATION }
  ],
  timestamp: null,
  source: 'transcript'
})

describe('messagesSinceLastRecap', () => {
  it('is the whole chat when it has no recap row', () => {
    const rows = [msg('a', 'user'), msg('b', 'assistant')]
    expect(messagesSinceLastRecap(rows).map((row) => row.id)).toEqual(['a', 'b'])
  })

  it('starts after the newest recap row', () => {
    const rows = [
      msg('a', 'user'),
      recapRow('r1'),
      msg('b', 'user'),
      recapRow('r2'),
      msg('c', 'assistant')
    ]
    expect(messagesSinceLastRecap(rows).map((row) => row.id)).toEqual(['c'])
  })

  it('is empty right after a recap', () => {
    expect(messagesSinceLastRecap([msg('a', 'user'), recapRow('r')])).toEqual([])
  })
})

describe('sessionRecapPart', () => {
  it('counts only your own prompts', () => {
    const rows = [msg('a', 'user'), msg('b', 'assistant'), msg('c', 'user')]
    expect(sessionRecapPart(rows).prompts).toBe(2)
  })
})
