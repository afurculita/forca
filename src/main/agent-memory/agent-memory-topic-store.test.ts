import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { parseSavedTopics } from '../../shared/agent-memory/agent-memory-sync-topics'
import { createAgentMemoryFiles } from './agent-memory-files'
import { createAgentMemoryTopicStore } from './agent-memory-topic-store'

let root: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'orca-memory-topics-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe('topic store', () => {
  it('reads the last good copy when topics.json is broken, and repairs it on the next change', async () => {
    const topics = createAgentMemoryTopicStore({
      files: createAgentMemoryFiles(),
      root: () => root
    })
    await topics.set('career', { loads: 'always' })
    await topics.set('garden', { name: 'Garden' })
    const file = join(root, 'you', 'topics.json')
    await writeFile(file, '[{"id": "career", "loads": "alw', 'utf8')

    const read = await topics.list()
    expect(read.find((topic) => topic.id === 'career')?.loads).toBe('always')
    expect(read.some((topic) => topic.id === 'garden')).toBe(true)

    await topics.set('life', { loads: 'always' })
    const saved = parseSavedTopics(await readFile(file, 'utf8'))
    expect(saved?.map((entry) => entry.id)).toEqual(['career', 'garden', 'life'])
  })
})
