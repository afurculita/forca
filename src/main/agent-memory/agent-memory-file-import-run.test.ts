import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  findAgentMemoryFiles,
  importAgentMemoryFiles,
  importClaudeExport,
  importPastedMemory,
  readClaudeExport
} from './agent-memory-file-import-run'

let base: string
let saved: { home?: string; codex?: string }
const queued: { scope: string; fact: string; source: string }[] = []
const memory = {
  importToInbox: async (
    facts: readonly { scope: { key: string }; fact: string }[],
    source: string
  ) => {
    queued.push(...facts.map((entry) => ({ scope: entry.scope.key, fact: entry.fact, source })))
    return { queued: facts.length, skipped: 0 }
  }
}
const repo = () => ({ path: join(base, 'garden'), displayName: 'garden', gitRemoteIdentity: null })
const known = () => ({ repos: [{ ...repo(), id: 'r1' }] as never[] })

async function put(path: string, text: string): Promise<void> {
  await mkdir(join(path, '..'), { recursive: true })
  await writeFile(path, text, 'utf8')
}

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'orca-file-import-'))
  saved = { home: process.env.HOME, codex: process.env.CODEX_HOME }
  process.env.HOME = join(base, 'home')
  delete process.env.CODEX_HOME
  queued.length = 0
  await put(
    join(base, 'home', '.claude', 'CLAUDE.md'),
    '- Never commit secrets\n- Prefer pnpm over npm\n'
  )
  await put(join(base, 'garden', 'AGENTS.md'), '# Garden\n\n- Run the tests with pnpm test\n')
  await put(join(base, 'outside', 'CLAUDE.md'), '- Secret line\n')
})

afterEach(async () => {
  process.env.HOME = saved.home
  if (saved.codex !== undefined) {
    process.env.CODEX_HOME = saved.codex
  }
  await rm(base, { recursive: true, force: true })
})

describe('file import', () => {
  it('finds the home and project instruction files with their line counts', async () => {
    const found = await findAgentMemoryFiles(known())
    expect(found.map((file) => [file.shown, file.scopeKey === 'you', file.lines])).toEqual([
      ['~/.claude/CLAUDE.md', true, 2],
      [join(base, 'garden', 'AGENTS.md'), false, 1]
    ])
  })

  it('queues found files to their shelves and refuses any other path', async () => {
    const outcome = await importAgentMemoryFiles(memory, known(), [
      join(base, 'home', '.claude', 'CLAUDE.md'),
      join(base, 'garden', 'AGENTS.md')
    ])
    expect(outcome).toEqual({ files: 2, queued: 3, skipped: 0 })
    expect(queued[0]).toEqual({
      scope: 'you',
      fact: 'Rule: Never commit secrets',
      source: 'file ~/.claude/CLAUDE.md'
    })
    expect(queued[2]?.scope.startsWith('project:')).toBe(true)
    await expect(
      importAgentMemoryFiles(memory, known(), [join(base, 'outside', 'CLAUDE.md')])
    ).rejects.toThrow('Not a memory file Orca found')
    expect(queued).toHaveLength(3)
  })

  it("reads only the text files of Claude's export .zip into You", async () => {
    const zip = zipSync({
      'memory/profile.md': strToU8('- [stated] name: Sam\n'),
      'memory/topics/garden.md': strToU8('- [stated] Grows tomatoes on the balcony\n'),
      '__MACOSX/memory/._profile.md': strToU8('junk'),
      'memory/photo.png': new Uint8Array([1, 2, 3])
    })
    expect((await readClaudeExport('export.zip', zip)).map((file) => file.path).sort()).toEqual([
      'memory/profile.md',
      'memory/topics/garden.md'
    ])
    const outcome = await importClaudeExport(memory, { name: 'export.zip', data: zip })
    expect(outcome).toEqual({ files: 2, queued: 2, skipped: 0 })
    expect(queued.every((entry) => entry.scope === 'you' && entry.source === 'claude export')).toBe(
      true
    )
  })

  it('refuses an export with too many files before unpacking it', async () => {
    const many = Object.fromEntries(
      Array.from({ length: 501 }, (_, i) => [`m/${i}.md`, strToU8('- [stated] a line of text\n')])
    )
    await expect(readClaudeExport('big.zip', zipSync(many))).rejects.toThrow('too large')
  })
})

describe('paste import', () => {
  it('queues a pasted answer into You, named after the AI it came from', async () => {
    const outcome = await importPastedMemory(memory, {
      text: '## Preferences\n- [unknown] - Writes in British English',
      from: 'chatgpt'
    })
    expect(outcome).toEqual({ files: 1, queued: 1, skipped: 0 })
    expect(queued).toEqual([
      { scope: 'you', fact: 'Prefers: Writes in British English', source: 'paste chatgpt' }
    ])
  })

  it('refuses a paste with nothing to import', async () => {
    await expect(
      importPastedMemory(memory, { text: 'Sorry, I have no memory.', from: 'gemini' })
    ).rejects.toThrow('Found no lines')
  })
})
