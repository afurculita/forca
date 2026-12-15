import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { isSensitiveAgentMemoryLine } from '../../shared/agent-memory/agent-memory-topics'
import { createAgentMemoryFiles } from './agent-memory-files'
import { createAgentMemoryPrivate } from './agent-memory-private'
import { createAgentMemoryRouted } from './agent-memory-routed'
import { youScope } from './agent-memory-scopes'
import { createAgentMemoryService } from './agent-memory-service'

let base: string
const shared = (): string => join(base, 'memory')
const kept = (): string => join(base, 'memory-private')
const typed = { source: 'Claude chat "health"', sessionId: 'chat-1', personTyped: true }
const untyped = { source: 'a terminal agent', sessionId: null, personTyped: false }
const now = () => new Date(2026, 11, 16)

function setup() {
  const main = createAgentMemoryService({ files: createAgentMemoryFiles(), root: shared, now })
  const store = createAgentMemoryPrivate({ files: createAgentMemoryFiles(), root: kept, now })
  return { main, store, memory: createAgentMemoryRouted(main, store) }
}

const read = (path: string): Promise<string> => readFile(path, 'utf8').catch(() => '')
const allergy = 'Fact: Allergic to penicillin · topic: health'

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'orca-agent-memory-private-'))
})

afterEach(async () => {
  await rm(base, { recursive: true, force: true })
})

describe('private agent memory', () => {
  it('never lets the synced memory take a health, money or family fact', async () => {
    const { main } = setup()
    const scope = youScope(shared())
    const result = await main.add({ scope, text: allergy, kind: 'fact', caller: typed })
    expect(result).toMatchObject({ status: 'refused', reason: 'sensitive' })
    expect(await read(join(shared(), 'you', 'MEMORY.md'))).toBe('')
  })

  it('refuses such facts while the person keeps none', async () => {
    const { memory } = setup()
    const scope = youScope(shared())
    const result = await memory.add({ scope, text: allergy, kind: 'fact', caller: typed })
    expect(result).toMatchObject({ status: 'refused', reason: 'private-off' })
  })

  it('keeps them on this machine only, counted but not loaded, found by search', async () => {
    const { memory, store } = setup()
    await store.setKeeps(true)
    expect((await stat(kept())).mode & 0o777).toBe(0o700)
    const scope = youScope(shared())
    const saved = await memory.add({ scope, text: allergy, kind: 'fact', caller: typed })
    expect(saved.status).toBe('saved')

    expect(await read(join(kept(), 'you', 'MEMORY.md'))).toContain('penicillin')
    expect(await read(join(kept(), 'history.jsonl'))).toContain('penicillin')
    expect(await read(join(shared(), 'you', 'MEMORY.md'))).not.toContain('penicillin')
    expect(await read(join(shared(), 'history.jsonl'))).not.toContain('penicillin')

    const [you] = await memory.show([scope])
    expect(you.lines.join('\n')).not.toContain('penicillin')
    expect(you.held).toEqual([{ topic: 'health', count: 1 }])

    const hits = await memory.search([scope], 'penicillin')
    expect(hits).toHaveLength(1)
    expect(hits[0].file).toContain('private')

    const gone = await memory.forget({ scopes: [scope], words: 'penicillin', caller: typed })
    expect(gone.status).toBe('done')
    expect(await read(join(kept(), 'you', 'MEMORY.md'))).not.toContain('penicillin')
  })

  it('keeps a private rule only when the person says it, with no inbox', async () => {
    const { memory, store } = setup()
    await store.setKeeps(true)
    const scope = youScope(shared())
    const text = 'Rule: Never mention my diet · topic: health'
    const result = await memory.add({ scope, text, kind: 'rule', caller: untyped })
    expect(result).toMatchObject({ status: 'refused', reason: 'needs-person' })
    expect(await read(join(kept(), 'inbox.md'))).toBe('')
    expect(await read(join(shared(), 'inbox.md'))).toBe('')
  })

  it('knows a whole line in a private topic, past its source', () => {
    expect(isSensitiveAgentMemoryLine(`- 2026-12-16 ${allergy} · from: Claude chat "x"`)).toBe(true)
    expect(isSensitiveAgentMemoryLine('- 2026-12-16 Fact: Runs trails · topic: life')).toBe(false)
  })
})
