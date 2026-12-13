import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createAgentMemoryFiles } from './agent-memory-files'
import { projectScope, youScope } from './agent-memory-scopes'
import { createAgentMemoryService } from './agent-memory-service'

let root: string
const typed = { source: 'Codex chat "fix login"', sessionId: 'chat-1', personTyped: true }
const untyped = { source: 'a terminal agent', sessionId: null, personTyped: false }

function service() {
  return createAgentMemoryService({
    files: createAgentMemoryFiles(),
    root: () => root,
    now: () => new Date(2026, 11, 13)
  })
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'orca-agent-memory-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe('agent memory service', () => {
  it('shows a scope with no file as empty', async () => {
    const [shown] = await service().show([youScope(root)])
    expect(shown.lines).toEqual([])
  })

  it('keeps every fact when agents save at once', async () => {
    const memory = service()
    const scope = youScope(root)
    // Distinct words per fact, so none reads as a near repeat of another.
    const facts = Array.from(
      { length: 12 },
      (_, index) => `Lesson: step${index}a needs cache${index}b and host${index}c`
    )
    const results = await Promise.all(
      facts.map((text) => memory.add({ scope, text, kind: null, caller: typed }))
    )
    expect(results.every((result) => result.status === 'saved')).toBe(true)
    const [shown] = await memory.show([scope])
    expect(shown.lines.filter((line) => line.startsWith('- '))).toHaveLength(12)
    expect(shown.lines.join('\n')).toContain('· from: Codex chat "fix login"')
  })

  it('sends lines that speak for the person to the inbox unless they typed them', async () => {
    const memory = service()
    const scope = projectScope(root, {
      path: '/work/repo',
      displayName: 'repo',
      gitRemoteIdentity: {
        canonicalKey: 'github.com/org/repo',
        remoteName: 'origin',
        remoteUrl: 'x'
      }
    })
    const waiting = await memory.add({
      scope,
      text: 'drop Redis',
      kind: 'decision',
      caller: untyped
    })
    expect(waiting).toMatchObject({ status: 'inbox', scope: 'project:github.com-org-repo' })
    expect((await memory.show([scope]))[0].lines.join('\n')).not.toContain('Redis')

    const kept = await memory.resolveInbox({ action: 'keep', numbers: null })
    expect(kept.kept).toEqual(['Decided: drop Redis'])
    const text = await readFile(join(root, 'projects', 'github.com-org-repo', 'MEMORY.md'), 'utf8')
    expect(text).toContain('- 2026-12-13 Decided: drop Redis · from: a terminal agent')
    expect(await memory.inbox()).toEqual([])
  })

  it('forgets and replaces only a line the words name alone', async () => {
    const memory = service()
    const scope = youScope(root)
    await memory.add({ scope, text: 'Prefers: npm for installs', kind: null, caller: typed })
    await memory.add({
      scope,
      text: 'Lesson: npm ci is slow on CI runners',
      kind: null,
      caller: typed
    })
    expect(await memory.forget({ scopes: [scope], words: 'npm', caller: typed })).toMatchObject({
      status: 'ambiguous'
    })
    const replaced = await memory.replace({
      scopes: [scope],
      words: 'npm for installs',
      text: 'pnpm for installs',
      kind: 'preference',
      caller: typed
    })
    expect(replaced).toMatchObject({ status: 'done', result: { status: 'saved' } })
    const lines = (await memory.show([scope]))[0].lines.join('\n')
    expect(lines).toContain('Prefers: pnpm for installs')
    expect(lines).not.toContain('Prefers: npm for installs')
    const history = await readFile(join(root, 'history.jsonl'), 'utf8')
    expect(history.trim().split('\n')).toHaveLength(3)
  })

  it('undoes a change, putting the old line back with its date and source', async () => {
    const memory = service()
    const scope = youScope(root)
    await memory.add({ scope, text: 'Prefers: npm for installs', kind: null, caller: typed })
    await memory.replace({
      scopes: [scope],
      words: 'npm for installs',
      text: 'pnpm for installs',
      kind: 'preference',
      caller: untyped
    })
    // The replace waited in the inbox: changing what the person said needs their yes.
    expect((await memory.show([scope]))[0].lines.join('\n')).toContain('Prefers: npm for installs')
    const forgotten = await memory.forget({
      scopes: [scope],
      words: 'npm for installs',
      caller: typed
    })
    expect(forgotten).toMatchObject({ status: 'done', historyId: expect.any(String) })

    const [newest] = await memory.history()
    expect(newest).toMatchObject({ scope: 'you', author: 'Codex chat "fix login"' })
    expect(await memory.undo(newest.id)).toMatchObject({ status: 'done' })
    const back = (await memory.show([scope]))[0].lines.join('\n')
    expect(back).toContain('- 2026-12-13 Prefers: npm for installs · from: Codex chat "fix login"')
    expect(await memory.undo(newest.id)).toEqual({ status: 'nothing' })
    expect((await memory.history())[0].by).toEqual({ kind: 'undo', of: newest.id })
  })
})
