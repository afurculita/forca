import { describe, expect, it } from 'vitest'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import { lastReplyOf } from './use-next-steps'

function row(id: string, role: NativeChatMessage['role'], text?: string): NativeChatMessage {
  return {
    id,
    role,
    blocks: text === undefined ? [] : [{ type: 'text', text }],
    timestamp: null,
    source: 'transcript'
  }
}

describe('lastReplyOf', () => {
  it("takes the turn's last reply and the ask before it", () => {
    expect(
      lastReplyOf([
        row('u1', 'user', 'do next'),
        row('a1', 'assistant', 'Looking.'),
        row('t1', 'tool'),
        row('a2', 'assistant', 'Next up is step 5.'),
        row('r1', 'reasoning', 'hm')
      ])
    ).toEqual({ id: 'a2', reply: 'Next up is step 5.', ask: 'do next' })
  })

  it('gives nothing when the person spoke last', () => {
    expect(lastReplyOf([row('a1', 'assistant', 'Hi'), row('u1', 'user', 'go')])).toBeNull()
  })

  it('gives nothing when the last reply has no text', () => {
    expect(lastReplyOf([row('u1', 'user', 'go'), row('a1', 'assistant')])).toBeNull()
  })
})
