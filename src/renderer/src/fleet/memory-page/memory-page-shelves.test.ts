import { describe, expect, it } from 'vitest'
import type { AgentMemoryOverview } from '../../../../shared/agent-memory/agent-memory-overview-types'
import { mergeAgentMemoryTopics } from '../../../../shared/agent-memory/agent-memory-topics'
import { memoryDayLabel, memoryFactBody, memoryShelves } from './memory-page-shelves'

const overview = (you: string, project: string, keep = false): AgentMemoryOverview => ({
  scopes: [
    { key: 'you', label: 'You', text: you },
    { key: 'project:forca', label: 'forca', text: project }
  ],
  inbox: [],
  reflect: null,
  sync: {
    remote: null,
    lastSyncAt: null,
    lastError: null,
    reflectHost: null,
    reflectsHere: true,
    thisMachine: 'mac'
  },
  topics: mergeAgentMemoryTopics([]),
  private: { keep }
})

describe('memory page shelves', () => {
  it('shows the starter topics for You, but hides empty sensitive ones', () => {
    const [you] = memoryShelves(overview('- 2026-12-15 Fact: has a dog · topic: health', ''))
    const ids = you.topics.map((topic) => topic.id)
    expect(ids).toContain('career')
    expect(ids).toContain('health')
    expect(ids).not.toContain('money')
    expect(you.factCount).toBe(1)
  })

  it('shows every topic of a project with no facts yet', () => {
    const [, project] = memoryShelves(overview('', ''))
    expect(project.topics.map((topic) => topic.id)).toEqual([
      'conventions',
      'lessons',
      'facts',
      'decisions'
    ])
  })

  it('shows the empty sensitive topics once the person keeps such facts', () => {
    const [you] = memoryShelves(overview('', '', true))
    expect(you.topics.map((topic) => topic.id)).toContain('money')
  })

  it('sorts project facts by kind and hides empty kinds', () => {
    const [, project] = memoryShelves(
      overview('', '- 2026-12-15 Lesson: run tests first\n- 2026-12-14 Fact: plans live in Tasks')
    )
    expect(project.topics.map((topic) => topic.id)).toEqual(['lessons', 'facts'])
  })

  it('labels days without the year this year', () => {
    expect(memoryDayLabel('2026-12-15', new Date('2026-12-20'))).not.toMatch(/2026/)
    expect(memoryDayLabel('2025-07-11', new Date('2026-12-20'))).toMatch(/2025/)
    expect(memoryDayLabel(null)).toBeNull()
  })

  it("drops the kind word and labels only the person's kinds", () => {
    const labels = { rule: 'Rule' }
    expect(memoryFactBody('Rule: never push', labels)).toEqual({
      text: 'never push',
      label: 'Rule'
    })
    expect(memoryFactBody('Fact: has a dog', labels)).toEqual({ text: 'has a dog', label: null })
    expect(memoryFactBody('plain line', labels)).toEqual({ text: 'plain line', label: null })
  })
})
