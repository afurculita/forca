import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  claudeProjectFolderFor,
  forkLocationAllowed,
  rewriteTranscriptFile,
  rewriteTranscriptPaths
} from './cross-workspace-fork'

const here = {
  executionHostId: 'local',
  wslDistro: null,
  workspaceId: 'child',
  workspaceKind: 'git-worktree'
} as const

describe('forkLocationAllowed', () => {
  it('lets Claude and Codex chats move to another workspace on the same host only', () => {
    const parent = { ...here, workspaceId: 'parent' }
    expect(forkLocationAllowed(here, here, 'gemini')).toBe(true)
    expect(forkLocationAllowed(here, parent, 'claude')).toBe(true)
    expect(forkLocationAllowed(here, parent, 'codex')).toBe(true)
    expect(forkLocationAllowed(here, parent, 'gemini')).toBe(false)
    expect(
      forkLocationAllowed(here, { ...parent, executionHostId: 'runtime:other' } as never, 'claude')
    ).toBe(false)
    expect(forkLocationAllowed(here, { ...parent, wslDistro: 'Ubuntu' }, 'claude')).toBe(false)
  })
})

describe('rewriteTranscriptPaths', () => {
  it('points whole paths at the new folder and leaves look-alike siblings alone', () => {
    const line = JSON.stringify({
      cwd: '/x/app-chat-ab12',
      text: 'Edited /x/app-chat-ab12/src/a.ts:3 and /x/app-chat-ab12-old/b.ts'
    })
    expect(JSON.parse(rewriteTranscriptPaths(line, '/x/app-chat-ab12/', '/x/app'))).toEqual({
      cwd: '/x/app',
      text: 'Edited /x/app/src/a.ts:3 and /x/app-chat-ab12-old/b.ts'
    })
  })

  it('rewrites a file in place', async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'forca-rewrite-'))
    const file = path.join(dir, 'c.jsonl')
    writeFileSync(file, '{"cwd":"/a/child"}\n{"cwd":"/a/child"}\n')
    await rewriteTranscriptFile(file, '/a/child', '/a/main')
    expect(readFileSync(file, 'utf8')).toBe('{"cwd":"/a/main"}\n{"cwd":"/a/main"}\n')
  })
})

describe('claudeProjectFolderFor', () => {
  it('names the folder as Claude does, and finds a hashed one for long paths', async () => {
    const projects = mkdtempSync(path.join(os.tmpdir(), 'forca-projects-'))
    expect(await claudeProjectFolderFor(projects, '/Users/me/app')).toBe(
      path.join(projects, '-Users-me-app')
    )
    const long = `/${'d'.repeat(230)}`
    expect(await claudeProjectFolderFor(projects, long)).toBeNull()
    const hashed = `${`-${'d'.repeat(230)}`.slice(0, 200)}-abc123`
    mkdirSync(path.join(projects, hashed))
    expect(await claudeProjectFolderFor(projects, long)).toBe(path.join(projects, hashed))
  })
})
