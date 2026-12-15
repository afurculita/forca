import { describe, expect, it } from 'vitest'
import {
  AGENT_MEMORY_YOU_TOPICS,
  agentMemoryTopicId,
  askedTopicIds,
  groupAgentMemoryByTopic,
  linesForSession,
  mergeAgentMemoryTopics,
  splitAgentMemoryTopic,
  withAgentMemoryTopic,
  youTopicOf
} from './agent-memory-topics'
import { parseBotMemoryFacts } from '../bot-memory-lines'
import { refuseAgentMemoryFact } from './agent-memory-facts'

describe('agent memory topics', () => {
  it('reads and writes the topic tag before the source', () => {
    const line =
      '- 2026-12-15 Fact: contract ends Dec 2026 · topic: career · from: Claude chat "cv"'
    const fact = parseBotMemoryFacts(line)[0]
    expect(fact.source).toBe('Claude chat "cv"')
    expect(splitAgentMemoryTopic(fact.text)).toEqual({
      text: 'Fact: contract ends Dec 2026',
      topic: 'career'
    })
    expect(withAgentMemoryTopic('Fact: x · topic: career', 'life')).toBe('Fact: x · topic: life')
    expect(withAgentMemoryTopic('Fact: x · topic: career', null)).toBe('Fact: x')
  })

  it('makes topic ids from names', () => {
    expect(agentMemoryTopicId('Tools & setup')).toBe('tools-setup')
    expect(agentMemoryTopicId('  Side Projects! ')).toBe('side-projects')
  })

  it('keeps the starter set and adds saved topics and changes', () => {
    const topics = mergeAgentMemoryTopics([
      { id: 'career', loads: 'always' },
      { id: 'side-projects', name: 'Side projects' },
      { id: 'unsorted' }
    ])
    expect(topics.find((t) => t.id === 'career')?.loads).toBe('always')
    expect(topics.at(-1)).toMatchObject({ id: 'side-projects', loads: 'always' })
    expect(topics).toHaveLength(AGENT_MEMORY_YOU_TOPICS.length + 1)
  })

  it('leaves asked topics out of a session and counts them', () => {
    const asked = askedTopicIds(mergeAgentMemoryTopics([]))
    const { lines, held } = linesForSession(
      [
        '# Memory',
        '- 2026-12-15 Rule: short sentences · topic: rules',
        '- 2026-12-15 Fact: runs trails · topic: life',
        '- 2026-12-15 Fact: no topic'
      ],
      asked
    )
    expect(lines).toHaveLength(3)
    expect(held.get('life')).toBe(1)
  })

  it('groups facts by topic, kinds giving untagged ones a home', () => {
    const memory = [
      '- 2026-12-15 Rule: never push · topic: rules',
      '- 2026-12-14 Prefers: tabs',
      '- 2026-12-13 Fact: owns a cat',
      '- 2026-12-12 Fact: likes jazz · topic: music'
    ].join('\n')
    const groups = groupAgentMemoryByTopic(memory, mergeAgentMemoryTopics([]), youTopicOf)
    const by = new Map(groups.map((g) => [g.id, g]))
    expect(by.get('rules')?.facts.map((f) => f.text)).toEqual(['Rule: never push'])
    expect(by.get('rules')?.updated).toBe('2026-12-15')
    expect(by.get('working-style')?.facts).toHaveLength(1)
    expect(by.get('music')?.facts).toHaveLength(1)
    expect(groups.at(-1)?.id).toBe('unsorted')
  })

  it('does not count the tag as words of the fact', () => {
    const memory = '- 2026-12-15 Fact: walks the dog every morning · topic: life'
    expect(
      refuseAgentMemoryFact(memory, 'Fact: walks the dog every morning · topic: health')
    ).toMatchObject({
      reason: 'duplicate'
    })
  })
})
