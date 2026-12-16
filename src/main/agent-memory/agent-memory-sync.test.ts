import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createAgentMemoryFiles } from './agent-memory-files'
import { agentMemoryFile } from './agent-memory-history'
import { youScope } from './agent-memory-scopes'
import { createAgentMemoryService } from './agent-memory-service'
import { createAgentMemorySync } from './agent-memory-sync'
import { createAgentMemoryTopicStore } from './agent-memory-topic-store'

const run = promisify(execFile)
const git = async (args: string[], cwd: string): Promise<string> =>
  (await run('git', args, { cwd, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })).stdout

let top: string
const typed = { source: null, sessionId: null, personTyped: true }

function machine(name: string) {
  const root = join(top, name)
  const files = createAgentMemoryFiles()
  return {
    root,
    memory: createAgentMemoryService({
      files,
      root: () => root,
      now: () => new Date(2026, 11, 13)
    }),
    sync: createAgentMemorySync({ root: () => root, files, git }),
    text: () => readFile(agentMemoryFile(youScope(root)), 'utf8').catch(() => '')
  }
}

beforeEach(async () => {
  top = await mkdtemp(join(tmpdir(), 'orca-memory-sync-'))
  await run('git', ['init', '-q', '--bare', '-b', 'main', join(top, 'remote.git')])
})

afterEach(async () => {
  await rm(top, { recursive: true, force: true })
})

// Each test runs real git (init, commit, fetch, merge, push) many times; that takes seconds.
describe('agent memory git sync', { timeout: 30_000 }, () => {
  it('merges facts from both machines and keeps removals removed', async () => {
    const remote = join(top, 'remote.git')
    const mac = machine('mac')
    const server = machine('server')
    const add = (m: ReturnType<typeof machine>, text: string) =>
      m.memory.add({ scope: youScope(m.root), text, kind: 'lesson', caller: typed })

    await add(mac, 'zebra crossings need the blue sign')
    await mac.sync.configure(remote)
    await mac.sync.sync()
    await server.sync.configure(remote)
    await server.sync.sync()
    expect(await server.text()).toContain('zebra crossings')

    // Both change at once: each adds a fact, the Mac forgets the shared one.
    await add(mac, 'kettles boil faster with the lid on')
    await mac.memory.forget({
      scopes: [youScope(mac.root)],
      words: 'zebra crossings',
      caller: typed
    })
    await add(server, 'penguins live in the south')
    await mac.sync.sync()
    const merged = await server.sync.sync()
    expect(merged.brought).toBe(true)
    await mac.sync.sync()

    for (const m of [mac, server]) {
      const text = await m.text()
      expect(text).toContain('kettles boil')
      expect(text).toContain('penguins live')
      expect(text).not.toContain('zebra crossings')
    }
    expect((await server.sync.readState()).lastError).toBeNull()
  })

  it('merges topic changes from both machines topic by topic, never into broken JSON', async () => {
    const remote = join(top, 'remote.git')
    const mac = machine('mac')
    const server = machine('server')
    const topicsOf = (m: ReturnType<typeof machine>) =>
      createAgentMemoryTopicStore({ files: createAgentMemoryFiles(), root: () => m.root })

    await topicsOf(mac).set('career', { loads: 'asked' })
    await mac.sync.configure(remote)
    await mac.sync.sync()
    await server.sync.configure(remote)
    await server.sync.sync()

    // Both change the same file at once: the Mac loads Career always, the server adds a topic.
    await topicsOf(mac).set('career', { loads: 'always' })
    await topicsOf(server).set('garden', { name: 'Garden' })
    await mac.sync.sync()
    await server.sync.sync()
    await mac.sync.sync()

    for (const m of [mac, server]) {
      const topics = await topicsOf(m).list()
      expect(topics.find((topic) => topic.id === 'career')?.loads).toBe('always')
      expect(topics.find((topic) => topic.id === 'garden')?.name).toBe('Garden')
      expect(() =>
        JSON.parse(readFileSync(join(m.root, 'you', 'topics.json'), 'utf8'))
      ).not.toThrow()
    }
  })

  it('brings a forgotten fact back on both machines when its forget is undone', async () => {
    const remote = join(top, 'remote.git')
    const mac = machine('mac')
    const server = machine('server')
    await mac.memory.add({
      scope: youScope(mac.root),
      text: 'herons fish at dawn',
      kind: 'fact',
      caller: typed
    })
    await mac.sync.configure(remote)
    await mac.sync.sync()
    await server.sync.configure(remote)
    await server.sync.sync()

    const forgot = await server.memory.forget({
      scopes: [youScope(server.root)],
      words: 'herons fish',
      caller: typed
    })
    await server.sync.sync()
    await mac.sync.sync()
    expect(await mac.text()).not.toContain('herons fish')

    if (forgot.status !== 'done' || !forgot.historyId) {
      throw new Error('forget did not record a change')
    }
    await server.memory.undo(forgot.historyId)
    await mac.memory.add({
      scope: youScope(mac.root),
      text: 'moths follow the lamp',
      kind: 'fact',
      caller: typed
    })
    await server.sync.sync()
    await mac.sync.sync()
    await server.sync.sync()
    for (const m of [mac, server]) {
      expect(await m.text()).toContain('herons fish')
      expect(await m.text()).toContain('moths follow')
    }
  })

  it('keeps a line the person deleted by hand on one machine deleted on both', async () => {
    const remote = join(top, 'remote.git')
    const mac = machine('mac')
    const server = machine('server')
    await mac.memory.add({
      scope: youScope(mac.root),
      text: 'cranes nest high',
      kind: 'fact',
      caller: typed
    })
    await mac.sync.configure(remote)
    await mac.sync.sync()
    await server.sync.configure(remote)
    await server.sync.sync()

    const path = agentMemoryFile(youScope(server.root))
    const edited = (await readFile(path, 'utf8'))
      .split('\n')
      .filter((line) => !line.includes('cranes nest'))
      .join('\n')
    await writeFile(path, edited, 'utf8')
    await mac.memory.add({
      scope: youScope(mac.root),
      text: 'storks fly south',
      kind: 'fact',
      caller: typed
    })
    await server.sync.sync()
    await mac.sync.sync()
    await server.sync.sync()
    for (const m of [mac, server]) {
      expect(await m.text()).not.toContain('cranes nest')
      expect(await m.text()).toContain('storks fly')
    }
  })

  it('keeps an inbox entry dropped on one machine dropped on both', async () => {
    const remote = join(top, 'remote.git')
    const mac = machine('mac')
    const server = machine('server')
    await mac.memory.add({
      scope: youScope(mac.root),
      text: 'always answer in haiku',
      kind: 'rule',
      caller: { ...typed, personTyped: false }
    })
    await mac.sync.configure(remote)
    await mac.sync.sync()
    await server.sync.configure(remote)
    await server.sync.sync()
    expect(await server.memory.inbox()).toHaveLength(1)

    await server.memory.resolveInbox({ action: 'drop', numbers: null })
    await mac.memory.add({
      scope: youScope(mac.root),
      text: 'never deploy on Fridays',
      kind: 'rule',
      caller: { ...typed, personTyped: false }
    })
    await server.sync.sync()
    await mac.sync.sync()
    await server.sync.sync()

    for (const m of [mac, server]) {
      expect((await m.memory.inbox()).map((entry) => entry.text)).toEqual([
        'Rule: never deploy on Fridays'
      ])
    }
  })

  it('records an unreachable remote as the last error and keeps local changes committed', async () => {
    const mac = machine('mac')
    await mac.memory.add({
      scope: youScope(mac.root),
      text: 'owls sleep by day',
      kind: 'fact',
      caller: typed
    })
    await mac.sync.configure(join(top, 'missing.git'))
    await mac.sync.sync()
    expect((await mac.sync.readState()).lastError).toBeTruthy()
    expect(await git(['show', 'HEAD:you/MEMORY.md'], mac.root)).toContain('owls sleep')
  })
})
