import { describe, expect, it } from 'vitest'
import {
  closestTopic,
  guessYouTopic,
  orderForSession,
  sortUntaggedYouFacts
} from './agent-memory-topic-sort'
import { AGENT_MEMORY_YOU_TOPICS, linesForSession } from './agent-memory-topics'

describe('topic guesses', () => {
  it('files by kind first, then by words, and never into a private topic', () => {
    expect(guessYouTopic('Never push without asking', 'rule')).toBe('rules')
    expect(guessYouTopic('Fact: Agent shells get plain gh', null)).toBe('tools-setup')
    expect(guessYouTopic('Fact: Asks recruiters for the full JD', null)).toBe('career')
    expect(guessYouTopic('Fact: Saves for a house deposit', null)).toBeNull()
  })

  it('sorts untagged facts once, putting the tag before the source', () => {
    const before = [
      '# Memory',
      '',
      '- 2026-12-15 Rule: Commit only when asked · from: chat',
      '- 2026-12-14 Fact: In zsh pass paths as an array',
      '- 2026-12-13 Fact: Lives near the sea · topic: life',
      '- 2026-12-12 Fact: Owns a red bike',
      ''
    ].join('\n')
    const after = sortUntaggedYouFacts(before)
    expect(after).toContain('Rule: Commit only when asked · topic: rules · from: chat')
    expect(after).toContain('In zsh pass paths as an array · topic: tools-setup')
    expect(after).toContain('Lives near the sea · topic: life\n')
    expect(after).toContain('Owns a red bike\n')
    expect(sortUntaggedYouFacts(after)).toBe(after)
  })

  it('reads a slip of the keyboard as the topic it nearly names', () => {
    expect(closestTopic('carrer', AGENT_MEMORY_YOU_TOPICS)).toBe('career')
    expect(closestTopic('rule', AGENT_MEMORY_YOU_TOPICS)).toBe('rules')
    expect(closestTopic('Tool setup', AGENT_MEMORY_YOU_TOPICS)).toBe('tools-setup')
    expect(closestTopic('gardening', AGENT_MEMORY_YOU_TOPICS)).toBeNull()
  })
})

describe('what a session reads', () => {
  it('reads rules first, then topic by topic, untagged last', () => {
    const lines = [
      '# Memory',
      '- 2026-12-15 Fact: Uses a Mac · topic: tools-setup',
      '- 2026-12-14 Fact: Owns a red bike',
      '- 2026-12-13 Rule: Never push · topic: tools-setup',
      '- 2026-12-12 Fact: Is a developer · topic: profile'
    ]
    expect(orderForSession(lines, ['profile', 'tools-setup'])).toEqual([
      '# Memory',
      '- 2026-12-13 Rule: Never push · topic: tools-setup',
      '- 2026-12-12 Fact: Is a developer · topic: profile',
      '- 2026-12-15 Fact: Uses a Mac · topic: tools-setup',
      '- 2026-12-14 Fact: Owns a red bike'
    ])
  })

  it('loads a rule even when its topic is read only by search', () => {
    const lines = [
      '- 2026-12-15 Rule: Always ask for the JD first · topic: career',
      '- 2026-12-14 Fact: Contract ends in December · topic: career'
    ]
    const session = linesForSession(lines, new Set(['career']))
    expect(session.lines).toEqual([lines[0]])
    expect(session.held.get('career')).toBe(1)
  })
})
