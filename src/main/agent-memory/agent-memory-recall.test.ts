import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { agentMemoryTopicLines } from '../../shared/agent-memory/agent-memory-topic-directory'
import { askedTopicIds } from '../../shared/agent-memory/agent-memory-topics'
import { createAgentMemoryFiles } from './agent-memory-files'
import { agentMemoryInstructions } from './agent-memory-instructions'
import { createAgentMemoryPrivate } from './agent-memory-private'
import { createAgentMemoryRouted } from './agent-memory-routed'
import { youScope } from './agent-memory-scopes'
import { createAgentMemoryService } from './agent-memory-service'
import { createAgentMemoryTopicStore } from './agent-memory-topic-store'

let base: string
const shared = (): string => join(base, 'memory')
const typed = { source: 'Claude chat', sessionId: 'chat-1', personTyped: true }

async function setup() {
  const files = createAgentMemoryFiles()
  const topics = createAgentMemoryTopicStore({ files, root: shared })
  const main = createAgentMemoryService({
    files,
    root: shared,
    now: () => new Date(2026, 11, 16),
    askedTopics: async () => askedTopicIds(await topics.list()),
    topics
  })
  const store = createAgentMemoryPrivate({ files, root: () => join(base, 'private') })
  await store.setKeeps(true)
  const memory = createAgentMemoryRouted(main, store, () => topics.list())
  const you = youScope(shared())
  const add = (text: string, kind: 'fact' | 'rule' | 'lesson', topic?: string) =>
    memory.add({ scope: you, text, kind, caller: typed, topic })
  return { memory, you, add }
}

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'orca-memory-recall-'))
})

afterEach(async () => {
  await rm(base, { recursive: true, force: true })
})

describe('recall', () => {
  it('lists the topics a session skips, with what they hold and when to load them', async () => {
    const { memory, you, add } = await setup()
    await add('Uses a Mac', 'fact')
    await add('Contract ends in December', 'fact', 'career')
    await add('Allergic to penicillin', 'fact', 'health')
    const text = agentMemoryInstructions(await memory.show([you]))
    expect(text).toContain('Uses a Mac')
    expect(text).not.toContain('Contract ends')
    expect(text).toContain('- career (1 fact): CV facts, jobs and recruiters. Load it when')
    expect(text).toContain('- health (1 fact)')
    expect(text).toContain('orca memory show --topic <topic>')
  })

  it('shows one topic in full, a near miss included, private ones from this machine', async () => {
    const { memory, you, add } = await setup()
    await add('Contract ends in December', 'fact', 'career')
    await add('Asks for the JD first', 'rule', 'career')
    await add('Uses a Mac', 'fact')
    await add('Allergic to penicillin', 'fact', 'health')

    const [career] = await memory.showTopic([you], 'carrer')
    expect(career.lines).toHaveLength(2)
    expect(career.lines.join('\n')).not.toContain('Uses a Mac')

    const [health] = await memory.showTopic([you], 'health')
    expect(health.lines.join('\n')).toContain('Allergic to penicillin')
    expect(await memory.showTopic([you], 'gardening')).toEqual([])
  })

  it('shows a project topic by kind', () => {
    const memory = [
      '# Memory',
      '- 2026-12-15 Lesson: Run tests offline',
      '- 2026-12-14 Fact: Plans live in Tasks'
    ].join('\n')
    expect(agentMemoryTopicLines(memory, 'project', 'lessons')).toEqual([
      '- 2026-12-15 Lesson: Run tests offline'
    ])
  })
})
