import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { checkTidyUpOps, memorySnapshot } from '../bots/soul-memory/bot-memory-ops'
import { createAgentMemoryFiles } from './agent-memory-files'
import { agentMemoryFile } from './agent-memory-history'
import { youScope } from './agent-memory-scopes'
import { createAgentMemoryService } from './agent-memory-service'

let root: string
const agent = { source: 'nightly review', sessionId: null, personTyped: false }

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'orca-agent-memory-tidy-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

it('retires a stale lesson into archive.md, with a history row, and leaves owner rules alone', async () => {
  const memory = createAgentMemoryService({
    files: createAgentMemoryFiles(),
    root: () => root,
    now: () => new Date(2026, 11, 13)
  })
  const scope = youScope(root)
  const lessons = [
    'Lesson: the build cache lives in .cache',
    'Lesson: deploys go through the staging server first',
    'Lesson: snapshot tests need the en locale',
    'Lesson: flaky login test needs a retry'
  ]
  for (const text of lessons) {
    await memory.add({ scope, text, kind: null, caller: agent })
  }
  await memory.add({
    scope,
    text: 'Rule: always use pnpm',
    kind: null,
    caller: { ...agent, personTyped: true }
  })
  const before = await readFile(agentMemoryFile(scope), 'utf8')
  const snapshot = memorySnapshot(before)
  const stale = snapshot.find((line) => line.fact.text.includes('.cache'))
  const rule = snapshot.find((line) => line.fact.text.includes('pnpm'))
  const { plan, skipped } = checkTidyUpOps(before, [
    { op: 'retire', line: stale?.ref, reason: 'stale' },
    { op: 'retire', line: rule?.ref, reason: 'wrong' }
  ])
  expect(skipped).toHaveLength(1)
  const made = await memory.tidy(scope, plan.change, agent)
  expect(made.historyId).not.toBeNull()
  const after = await readFile(agentMemoryFile(scope), 'utf8')
  expect(after).not.toContain('.cache')
  expect(after).toContain('always use pnpm')
  expect(await readFile(join(scope.folder, 'archive.md'), 'utf8')).toContain('.cache')
  const [row] = await memory.history()
  expect(JSON.stringify(row)).toContain('.cache')
})

it('keeps replaced and forgotten facts in archive.md with the day they ended', async () => {
  const memory = createAgentMemoryService({
    files: createAgentMemoryFiles(),
    root: () => root,
    now: () => new Date(2026, 11, 14)
  })
  const scope = youScope(root)
  const person = { ...agent, personTyped: true }
  await memory.add({ scope, text: 'Fact: the repo uses npm', kind: null, caller: person })
  await memory.add({ scope, text: 'Fact: builds run on CircleCI', kind: null, caller: person })
  await memory.replace({
    scopes: [scope],
    words: 'uses npm',
    text: 'Fact: the repo uses pnpm',
    kind: null,
    caller: person
  })
  await memory.forget({ scopes: [scope], words: 'CircleCI', caller: person })
  const archived = await readFile(join(scope.folder, 'archive.md'), 'utf8')
  expect(archived).toContain(
    'uses npm · from: nightly review · until 2026-12-14 (replaced by: Fact: the repo uses pnpm)'
  )
  expect(archived).toContain('CircleCI · from: nightly review · until 2026-12-14 (forgotten)')
  const hits = await memory.search([scope], 'npm')
  expect(hits.some((hit) => hit.file === 'archive.md')).toBe(true)
})
