import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  decisionFileName,
  decisionFileText,
  decisionTitle
} from '../../shared/agent-memory/agent-memory-project-knowledge'
import { createAgentMemoryFiles } from './agent-memory-files'
import { agentMemoryInstructions } from './agent-memory-instructions'
import { createAgentMemoryPrivate } from './agent-memory-private'
import { createAgentMemoryProjectKnowledge } from './agent-memory-project-knowledge'
import { createAgentMemoryRouted } from './agent-memory-routed'
import { projectScope } from './agent-memory-scopes'
import { createAgentMemoryService } from './agent-memory-service'

let base: string
const repo = (): string => join(base, 'site')
const scope = () =>
  projectScope(join(base, 'memory'), { path: repo(), displayName: 'site', gitRemoteIdentity: null })

async function put(path: string, text: string): Promise<void> {
  await mkdir(join(repo(), path, '..'), { recursive: true })
  await writeFile(join(repo(), path), text, 'utf8')
}

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'orca-project-knowledge-'))
  await put(
    'docs/knowledge/decisions/2026-12-15-gbrain.md',
    '---\nstatus: current\n---\n# GBrain for memory\n\nWe chose GBrain for local recall.\n'
  )
  await put(
    'docs/knowledge/decisions/2026-11-02-sqlite.md',
    '---\nstatus: replaced\n---\n# SQLite for memory\n'
  )
  await put('docs/knowledge/specs/sync.md', '# Sync between machines\n\nGit carries the memory.\n')
  await put('fleet/plans/tab-chat.md', '# Tab chat\n\nOne chat per room.\n')
})

afterEach(async () => {
  await rm(base, { recursive: true, force: true })
})

describe('project knowledge base', () => {
  it('lists the folder’s Markdown, decisions first, a replaced one marked', async () => {
    const knowledge = createAgentMemoryProjectKnowledge({ files: createAgentMemoryFiles() })
    const files = await knowledge.list(scope())
    expect(files.map((file) => [file.path, file.kind, file.current, file.date])).toEqual([
      ['docs/knowledge/decisions/2026-12-15-gbrain.md', 'decision', true, '2026-12-15'],
      ['docs/knowledge/decisions/2026-11-02-sqlite.md', 'decision', false, '2026-11-02'],
      ['docs/knowledge/specs/sync.md', 'spec', true, null]
    ])
    expect(files[0].title).toBe('GBrain for memory')
  })

  it('reads another folder once the person picks it, and never a path outside it', async () => {
    const knowledge = createAgentMemoryProjectKnowledge({ files: createAgentMemoryFiles() })
    await expect(knowledge.setFolder(scope(), '../elsewhere')).rejects.toThrow()
    await expect(knowledge.setFolder(scope(), '/etc')).rejects.toThrow()
    expect(await knowledge.setFolder(scope(), 'fleet/plans/')).toBe('fleet/plans')
    expect((await knowledge.list(scope())).map((file) => file.title)).toEqual(['Tab chat'])
    expect(await knowledge.read(scope(), 'fleet/plans/tab-chat.md')).toContain('One chat')
    await expect(knowledge.read(scope(), 'fleet/plans/../../secrets.md')).rejects.toThrow()
    await expect(knowledge.read(scope(), 'docs/knowledge/specs/sync.md')).rejects.toThrow()
  })

  it('gives a session an index of current files, and search lines from them', async () => {
    const files = createAgentMemoryFiles()
    const knowledge = createAgentMemoryProjectKnowledge({ files })
    const main = createAgentMemoryService({ files, root: () => join(base, 'memory') })
    const store = createAgentMemoryPrivate({ files, root: () => join(base, 'private') })
    const memory = createAgentMemoryRouted(main, store, async () => [], knowledge)

    const text = agentMemoryInstructions(await memory.show([scope()]))
    expect(text).toContain('Project knowledge base, in the repo at docs/knowledge.')
    expect(text).toContain(
      '- GBrain for memory (decision 2026-12-15, docs/knowledge/decisions/2026-12-15-gbrain.md)'
    )
    expect(text).not.toContain('SQLite for memory')

    const hits = await memory.search([scope()], 'local recall')
    expect(hits[0]?.file).toBe(join(repo(), 'docs/knowledge/decisions/2026-12-15-gbrain.md'))
  })

  it('proposes a title, a dated file name and frontmatter the index reads', () => {
    const fact = 'Decided: GBrain is the local memory layer; Mem0 and Cognee stay optional'
    expect(decisionTitle(fact.replace(/^Decided: /, ''))).toBe('GBrain is the local memory layer')
    expect(decisionFileName('2026-12-13', 'GBrain is the local memory layer')).toBe(
      '2026-12-13-gbrain-is-the-local-memory-layer.md'
    )
    expect(decisionFileName('soon', 'x')).toBeNull()
    expect(
      decisionFileText({
        title: 'Use GBrain',
        text: 'We use it.',
        date: '2026-12-13',
        source: null
      })
    ).toBe('---\nstatus: current\ndate: 2026-12-13\n---\n# Use GBrain\n\nWe use it.\n')
  })

  it('saves a decision file only as a new file, and leaves it uncommitted', async () => {
    const git = (...args: string[]) =>
      promisify(execFile)('git', args, { cwd: repo() }).then((out) => out.stdout)
    await git('init', '-q')
    await git('add', '-A')
    await git(
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@t',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-qm',
      'base'
    )
    const knowledge = createAgentMemoryProjectKnowledge({ files: createAgentMemoryFiles() })
    const decision = { title: 'GBrain for memory', text: '# GBrain\n', date: '2026-12-15' }

    const first = await knowledge.saveDecision(scope(), decision)
    const second = await knowledge.saveDecision(scope(), { ...decision, text: '# Again\n' })
    expect(first).toBe('docs/knowledge/decisions/2026-12-15-gbrain-for-memory.md')
    expect(second).toBe('docs/knowledge/decisions/2026-12-15-gbrain-for-memory-2.md')
    expect(await readFile(join(repo(), first), 'utf8')).toBe('# GBrain\n')

    expect(await git('rev-list', '--count', 'HEAD')).toBe('1\n')
    expect(await git('status', '--porcelain')).toContain('?? docs/knowledge/decisions/2026-12-15-')
  })
})
