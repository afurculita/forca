import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createAgentMemoryFiles } from './agent-memory-files'
import { agentMemoryFile } from './agent-memory-history'
import { youScope } from './agent-memory-scopes'
import { createAgentMemoryService } from './agent-memory-service'
import { createAgentMemoryTopicStore } from './agent-memory-topic-store'

let root: string
const typed = { source: 'Claude chat "setup"', sessionId: 'chat-1', personTyped: true }
const review = { source: 'nightly review', sessionId: null, personTyped: false }

function setup() {
  const files = createAgentMemoryFiles()
  const topics = createAgentMemoryTopicStore({ files, root: () => root })
  const memory = createAgentMemoryService({
    files,
    root: () => root,
    now: () => new Date(2026, 11, 16),
    topics
  })
  const listed = async (): Promise<string[]> => (await topics.list()).map((topic) => topic.id)
  return { memory, topics, listed, scope: youScope(root) }
}

const text = (): Promise<string> => readFile(agentMemoryFile(youScope(root)), 'utf8')

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'orca-memory-topics-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe('topics in the memory service', () => {
  it('files a fact saved without a topic, as the nightly review saves them', async () => {
    const { memory, scope } = setup()
    await memory.add({ scope, text: 'Agent shells get plain gh', kind: 'fact', caller: review })
    expect(await text()).toContain('Agent shells get plain gh · topic: tools-setup')
  })

  it('lists a new topic only once a fact in it is saved', async () => {
    const { memory, listed, scope } = setup()
    await memory.add({ scope, text: 'Uses a Mac', kind: 'fact', caller: typed })
    const repeat = await memory.add({
      scope,
      text: 'Uses a Mac',
      kind: 'fact',
      caller: typed,
      topic: 'Computers'
    })
    expect(repeat.status).toBe('refused')
    const waiting = await memory.add({
      scope,
      text: 'Bakes bread on Sundays',
      kind: 'preference',
      caller: review,
      topic: 'Baking'
    })
    expect(waiting.status).toBe('inbox')
    expect(await listed()).not.toContain('computers')
    expect(await listed()).not.toContain('baking')

    await memory.resolveInbox({ action: 'keep', numbers: null })
    expect(await listed()).toContain('baking')
  })

  it('marks the History row of the fact that started a topic, and no other', async () => {
    const { memory, scope } = setup()
    await memory.add({
      scope,
      text: 'Grows tomatoes',
      kind: 'fact',
      caller: typed,
      topic: 'Garden'
    })
    await memory.add({ scope, text: 'Grows basil', kind: 'fact', caller: typed, topic: 'garden' })
    const rows = await memory.history(10)
    expect(rows.map((row) => row.newTopic?.name ?? null)).toEqual([null, 'Garden'])
  })

  it('files a typo under the topic it nearly names', async () => {
    const { memory, listed, scope } = setup()
    await memory.add({
      scope,
      text: 'Contract ends in December',
      kind: 'fact',
      caller: typed,
      topic: 'carrer'
    })
    expect(await text()).toContain('Contract ends in December · topic: career')
    expect(await listed()).not.toContain('carrer')
  })

  it('sorts old untagged facts once, as one History row', async () => {
    const { memory, scope } = setup()
    const files = createAgentMemoryFiles()
    await files.update(agentMemoryFile(scope), '', () => ({
      text: '# Memory\n\n- 2026-12-01 Rule: Ask before pushing · from: chat\n',
      result: undefined
    }))
    expect(await memory.sortTopics(scope, { source: 'Orca topic sort', sessionId: null })).toBe(1)
    expect(await text()).toContain('Ask before pushing · topic: rules · from: chat')
    expect(await memory.sortTopics(scope, { source: 'Orca topic sort', sessionId: null })).toBe(0)
    expect((await memory.history(10)).map((row) => row.author)).toContain('Orca topic sort')
  })

  it('shows rules first, then topic by topic', async () => {
    const { memory, scope } = setup()
    await memory.add({ scope, text: 'Uses a Mac', kind: 'fact', caller: typed })
    await memory.add({ scope, text: 'Ask before pushing', kind: 'rule', caller: typed })
    const [shown] = await memory.show([scope])
    expect(shown.lines.find((line) => line.startsWith('- '))).toContain('Ask before pushing')
  })
})
