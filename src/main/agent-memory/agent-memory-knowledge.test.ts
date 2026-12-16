import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  isKnowledgeNoteName,
  knowledgeNoteName
} from '../../shared/agent-memory/agent-memory-knowledge'
import { createAgentMemoryFiles } from './agent-memory-files'
import { createAgentMemoryKnowledge } from './agent-memory-knowledge'
import { youScope } from './agent-memory-scopes'
import { createAgentMemoryService } from './agent-memory-service'

let root: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'orca-agent-memory-knowledge-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe('general knowledge notes', () => {
  it('names notes by their title and never takes a path', () => {
    expect(knowledgeNoteName('Release & ship checklist')).toBe('release-and-ship-checklist.md')
    expect(knowledgeNoteName('   ')).toBeNull()
    expect(isKnowledgeNoteName('../secrets.md')).toBe(false)
    expect(isKnowledgeNoteName('a/b.md')).toBe(false)
    expect(isKnowledgeNoteName('naming.md')).toBe(true)
  })

  it('writes, lists, keeps two notes of one title apart, and deletes', async () => {
    const files = createAgentMemoryFiles()
    const knowledge = createAgentMemoryKnowledge({ files, root: () => root })
    const first = await knowledge.write({ title: 'Naming', text: '# Naming\n\nCall it Forca.' })
    const second = await knowledge.write({ title: 'Naming', text: '# Naming again' })
    expect([first, second]).toEqual(['naming.md', 'naming-2.md'])
    expect(await knowledge.read('naming.md')).toBe('# Naming\n\nCall it Forca.\n')
    expect((await knowledge.list()).map((note) => note.title).sort()).toEqual([
      'Naming',
      'Naming again'
    ])
    await knowledge.remove('naming-2.md')
    expect((await knowledge.list()).map((note) => note.name)).toEqual(['naming.md'])
    await expect(knowledge.read('../x.md')).rejects.toThrow()
  })

  it('finds notes by words anywhere in their text, with the line that holds them', async () => {
    const files = createAgentMemoryFiles()
    const knowledge = createAgentMemoryKnowledge({ files, root: () => root })
    await knowledge.write({
      title: 'Release',
      text: '# Release\n\nFirst line.\n\n- Tag the build, then push the tag.\n'
    })
    await knowledge.write({ title: 'Other', text: '# Other\n\nNothing about it.' })
    expect(await knowledge.search('TAG push')).toEqual([
      { name: 'release.md', title: 'Release', line: 'Tag the build, then push the tag.' }
    ])
    expect(await knowledge.search('tag missing')).toEqual([])
  })

  it('is found by a memory search that reaches You, with the full path', async () => {
    const files = createAgentMemoryFiles()
    await createAgentMemoryKnowledge({ files, root: () => root }).write({
      title: 'Release',
      text: '# Release\n\nBuild for Linux on the server.'
    })
    const memory = createAgentMemoryService({ files, root: () => root })
    const hits = await memory.search([youScope(root)], 'linux server')
    expect(hits).toEqual([
      {
        scope: 'knowledge',
        file: join(root, 'knowledge', 'release.md'),
        line: 'Build for Linux on the server.'
      }
    ])
  })
})
