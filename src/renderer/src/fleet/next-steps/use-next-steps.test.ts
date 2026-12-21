// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import type { NativeChatMessage } from '../../../../shared/native-chat/native-chat-types'
import { earlierReplies, lastReplyOf, shownNextStepsKey, unusedActions } from './use-next-steps'
import {
  markNextStepsUsed,
  nextStepsEntry,
  resetNextStepsForTests,
  setNextStepsEntry,
  type NextStepsEntry
} from './next-steps-store'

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

describe('earlierReplies', () => {
  it("gives each earlier turn's last reply, newest first", () => {
    const messages = [
      row('a0', 'assistant', 'Hello.'),
      row('u1', 'user', 'one'),
      row('a1', 'assistant', 'First.'),
      row('a2', 'assistant', 'First done.'),
      row('a3', 'assistant'),
      row('u2', 'user', 'two'),
      row('a4', 'assistant', 'Second done.'),
      row('u3', 'user', 'three'),
      row('a5', 'assistant', 'Now.')
    ]
    expect(earlierReplies(messages, 5)).toEqual(['Second done.', 'First done.', 'Hello.'])
    expect(earlierReplies(messages, 1)).toEqual(['Second done.'])
  })
})

describe('shownNextStepsKey', () => {
  const entries: Record<string, NextStepsEntry> = {
    offers: { phase: 'ready', actions: [{ text: 'A' }, { text: 'B' }], used: ['A'] },
    usedUp: { phase: 'ready', actions: [{ text: 'A' }], used: ['A'] },
    none: { phase: 'ready', actions: [] },
    dismissed: { phase: 'done' },
    busy: { phase: 'busy' }
  }
  const entryOf = (key: string): NextStepsEntry | undefined => entries[key]

  it("shows the last reply's unused buttons", () => {
    expect(shownNextStepsKey('offers', [], entryOf)).toBe('offers')
    expect(unusedActions(entries.offers)).toEqual([{ text: 'B' }])
  })

  it('shows nothing while the last reply is being read, or once its buttons are used', () => {
    expect(shownNextStepsKey('busy', ['offers'], entryOf)).toBeNull()
    expect(shownNextStepsKey('missing', ['offers'], entryOf)).toBeNull()
    expect(shownNextStepsKey('usedUp', ['offers'], entryOf)).toBeNull()
  })

  it('keeps unused buttons from an earlier reply when the last one offers none', () => {
    expect(shownNextStepsKey('none', ['missing', 'none', 'offers'], entryOf)).toBe('offers')
    expect(shownNextStepsKey('none', ['dismissed', 'offers'], entryOf)).toBeNull()
    expect(shownNextStepsKey('none', ['usedUp', 'offers'], entryOf)).toBeNull()
  })
})

describe('next steps store', () => {
  beforeEach(() => resetNextStepsForTests())

  it('keeps found buttons and used ones across a restart', () => {
    setNextStepsEntry('k', { phase: 'ready', actions: [{ text: 'A' }, { text: 'B' }] })
    markNextStepsUsed('k', ['A'])
    setNextStepsEntry('d', { phase: 'done' })
    setNextStepsEntry('b', { phase: 'busy' })
    setNextStepsEntry('f', { phase: 'ready', actions: [] }, { keep: false })
    resetNextStepsForTests({ memoryOnly: true })
    expect(nextStepsEntry('k')).toEqual({
      phase: 'ready',
      actions: [{ text: 'A' }, { text: 'B' }],
      used: ['A']
    })
    expect(nextStepsEntry('d')).toEqual({ phase: 'done' })
    expect(nextStepsEntry('b')).toBeUndefined()
    expect(nextStepsEntry('f')).toBeUndefined()
  })
})
