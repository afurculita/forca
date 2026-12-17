import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createAgentMemoryFiles } from './agent-memory-files'
import { agentMemoryFile } from './agent-memory-history'
import { createAgentMemoryProjectKnowledge } from './agent-memory-project-knowledge'
import {
  MOVED_PROJECT_MEMORY_FILE,
  moveProjectMemoryIntoRepo,
  repoMemoryFile
} from './agent-memory-repo-memory'
import { projectScope, scopeOfKey, youScope } from './agent-memory-scopes'
import { createAgentMemoryService } from './agent-memory-service'

let base: string
const root = () => join(base, 'memory')
const repo = () => join(base, 'garden')
const scope = () =>
  projectScope(root(), { path: repo(), displayName: 'garden', gitRemoteIdentity: null })
const typed = { source: 'Codex chat "plants"', sessionId: 'chat-1', personTyped: true }

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'orca-repo-memory-'))
  await mkdir(repo(), { recursive: true })
})

afterEach(async () => {
  await rm(base, { recursive: true, force: true })
})

describe('project memory in the repo', () => {
  it("puts a project's MEMORY.md in its knowledge folder, and You's at home", () => {
    expect(agentMemoryFile(scope())).toBe(join(repo(), 'docs/knowledge/MEMORY.md'))
    expect(repoMemoryFile(youScope(root()))).toBeNull()
    const gone = projectScope(root(), {
      path: join(base, 'not-here'),
      displayName: 'gone',
      gitRemoteIdentity: null
    })
    expect(agentMemoryFile(gone)).toBe(join(gone.folder, 'MEMORY.md'))
  })

  it('finds the repo for a scope made from its key alone', () => {
    const key = scope().key
    const bare = scopeOfKey(root(), key)
    expect(bare && agentMemoryFile(bare)).toBe(join(repo(), 'docs/knowledge/MEMORY.md'))
  })

  it('saves facts into the repo file and nothing into ~/.orca/memory', async () => {
    const memory = createAgentMemoryService({ files: createAgentMemoryFiles(), root })
    await memory.add({ scope: scope(), text: 'Fact: Waters at dawn', kind: null, caller: typed })
    const text = await readFile(join(repo(), 'docs/knowledge/MEMORY.md'), 'utf8')
    expect(text).toContain('Fact: Waters at dawn')
    expect(existsSync(join(scope().folder, 'MEMORY.md'))).toBe(false)
  })

  it('moves the old memory in, adding only the lines the repo lacks', async () => {
    await mkdir(scope().folder, { recursive: true })
    await writeFile(
      join(scope().folder, 'MEMORY.md'),
      '# Memory\n\n- 2026-12-01 Fact: Uses SQLite\n- 2026-12-02 Rule: Never water at noon\n'
    )
    await mkdir(join(repo(), 'docs/knowledge'), { recursive: true })
    await writeFile(
      join(repo(), 'docs/knowledge/MEMORY.md'),
      '# Memory\n\n- 2026-12-01 Fact: Uses SQLite\n'
    )
    const files = createAgentMemoryFiles()
    expect(await moveProjectMemoryIntoRepo(files, scope())).toBe(true)
    expect(await readFile(join(repo(), 'docs/knowledge/MEMORY.md'), 'utf8')).toBe(
      '# Memory\n\n- 2026-12-01 Fact: Uses SQLite\n- 2026-12-02 Rule: Never water at noon\n'
    )
    expect(existsSync(join(scope().folder, 'MEMORY.md'))).toBe(false)
    expect(existsSync(join(scope().folder, MOVED_PROJECT_MEMORY_FILE))).toBe(true)
    expect(await moveProjectMemoryIntoRepo(files, scope())).toBe(false)
  })

  it('moves the file with the knowledge folder and keeps it out of the notes list', async () => {
    const files = createAgentMemoryFiles()
    const memory = createAgentMemoryService({ files, root })
    await memory.add({ scope: scope(), text: 'Fact: Waters at dawn', kind: null, caller: typed })
    const knowledge = createAgentMemoryProjectKnowledge({ files })
    expect(await knowledge.list(scope())).toEqual([])
    await knowledge.setFolder(scope(), 'notes')
    expect(agentMemoryFile(scope())).toBe(join(repo(), 'notes/MEMORY.md'))
    expect(await readFile(join(repo(), 'notes/MEMORY.md'), 'utf8')).toContain('Waters at dawn')
    expect(existsSync(join(repo(), 'docs/knowledge/MEMORY.md'))).toBe(false)
  })
})
