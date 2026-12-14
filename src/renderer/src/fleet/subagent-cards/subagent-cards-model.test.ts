import { describe, expect, it } from 'vitest'
import type { NativeChatSubagentEntry } from '../../../../shared/native-chat/native-chat-types'
import {
  SUBAGENT_CARD_RECENT_MS,
  subagentCardElapsed,
  subagentCardsShown
} from './subagent-cards-model'

const NOW = 10_000_000
const entry = (id: string, more: Partial<NativeChatSubagentEntry>): NativeChatSubagentEntry => ({
  id,
  label: id,
  state: 'working',
  ...more
})

describe('subagent cards', () => {
  it('shows running ones first, recent ended ones, and hides old or dismissed ones', () => {
    const shown = subagentCardsShown(
      [
        entry('done', { state: 'completed', startedAt: NOW - 5000, settledAt: NOW - 1000 }),
        entry('run', { startedAt: NOW - 9000 }),
        entry('old', { state: 'completed', settledAt: NOW - SUBAGENT_CARD_RECENT_MS - 1 }),
        entry('hidden', {})
      ],
      new Set(['hidden']),
      NOW
    )
    expect(shown.map((item) => item.id)).toEqual(['run', 'done'])
  })

  it('counts time to the end for an ended subagent', () => {
    expect(subagentCardElapsed(entry('a', { startedAt: NOW - 17 * 60_000 }), NOW)).toBe('17m')
    expect(
      subagentCardElapsed(
        entry('b', { state: 'completed', startedAt: NOW - 120_000, settledAt: NOW - 75_000 }),
        NOW
      )
    ).toBe('45s')
  })
})
