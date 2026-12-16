import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { mergeWorktreeIntoParent, worktreeIsPristine } from './merge-into-parent'

const git = (cwd: string, ...args: string[]): string =>
  execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()

function commit(cwd: string, file: string, text: string): void {
  writeFileSync(path.join(cwd, file), text)
  git(cwd, 'add', file)
  git(cwd, 'commit', '-q', '-m', `edit ${file}`)
}

let parentPath = ''
let childPath = ''

beforeEach(() => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'forca-merge-'))
  parentPath = path.join(root, 'repo')
  childPath = path.join(root, 'child')
  execFileSync('git', ['init', '-q', '-b', 'main', parentPath])
  git(parentPath, 'config', 'user.email', 'test@example.com')
  git(parentPath, 'config', 'user.name', 'Test')
  git(parentPath, 'config', 'commit.gpgsign', 'false')
  commit(parentPath, 'a.txt', 'one\n')
  git(parentPath, 'worktree', 'add', '-q', '-b', 'main-chat-ab12', childPath)
})

describe('mergeWorktreeIntoParent', () => {
  it('rebases the child onto the parent and fast-forwards the parent', async () => {
    commit(childPath, 'b.txt', 'from the chat\n')
    commit(parentPath, 'c.txt', 'meanwhile on main\n')
    const result = await mergeWorktreeIntoParent({ childPath, parentPath })
    expect(result).toEqual({
      ok: true,
      commits: 1,
      parentBranch: 'main',
      childBranch: 'main-chat-ab12'
    })
    expect(git(parentPath, 'rev-parse', 'main')).toBe(git(childPath, 'rev-parse', 'HEAD'))
    expect(git(parentPath, 'log', '--format=%s')).toBe('edit b.txt\nedit c.txt\nedit a.txt')
  })

  it('stops on unsaved edits and when there is nothing to merge', async () => {
    expect(await mergeWorktreeIntoParent({ childPath, parentPath })).toEqual({
      ok: false,
      reason: 'nothing'
    })
    writeFileSync(path.join(childPath, 'loose.txt'), 'not committed\n')
    expect(await mergeWorktreeIntoParent({ childPath, parentPath })).toMatchObject({
      ok: false,
      reason: 'child-dirty',
      detail: 'loose.txt'
    })
  })

  it('undoes a conflicting rebase and leaves the parent alone', async () => {
    commit(childPath, 'a.txt', 'chat version\n')
    commit(parentPath, 'a.txt', 'main version\n')
    const mainBefore = git(parentPath, 'rev-parse', 'main')
    const childBefore = git(childPath, 'rev-parse', 'HEAD')
    const result = await mergeWorktreeIntoParent({ childPath, parentPath })
    expect(result).toMatchObject({ ok: false, reason: 'conflict' })
    expect(git(parentPath, 'rev-parse', 'main')).toBe(mainBefore)
    expect(git(childPath, 'rev-parse', 'HEAD')).toBe(childBefore)
    expect(git(childPath, 'status', '--porcelain')).toBe('')
  })

  it('refuses paths from different repos', async () => {
    const other = mkdtempSync(path.join(os.tmpdir(), 'forca-merge-other-'))
    execFileSync('git', ['init', '-q', '-b', 'main', other])
    expect(await mergeWorktreeIntoParent({ childPath: other, parentPath })).toEqual({
      ok: false,
      reason: 'not-same-repo'
    })
  })
})

describe('worktreeIsPristine', () => {
  it('is true only while nothing was done in the child', async () => {
    expect(await worktreeIsPristine({ childPath, parentPath })).toBe(true)
    writeFileSync(path.join(childPath, 'loose.txt'), 'not committed\n')
    expect(await worktreeIsPristine({ childPath, parentPath })).toBe(false)
    git(childPath, 'add', 'loose.txt')
    git(childPath, 'commit', '-q', '-m', 'work')
    expect(await worktreeIsPristine({ childPath, parentPath })).toBe(false)
  })
})
