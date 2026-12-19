import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  clashingEdits,
  commitAllIn,
  dropChildBranch,
  mergeWorktreeIntoParent,
  previewWorktreeMerge,
  worktreeIsPristine
} from './merge-into-parent'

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

describe('the dirty-parent rule', () => {
  it('merges past parent edits in other files and keeps them', async () => {
    commit(childPath, 'b.txt', 'from the chat\n')
    writeFileSync(path.join(parentPath, 'notes.txt'), 'not committed\n')
    writeFileSync(path.join(parentPath, 'a.txt'), 'edited, not committed\n')
    expect(await mergeWorktreeIntoParent({ childPath, parentPath })).toMatchObject({ ok: true })
    expect(git(parentPath, 'rev-parse', 'main')).toBe(git(childPath, 'rev-parse', 'HEAD'))
    expect(git(parentPath, 'status', '--porcelain')).toBe('M a.txt\n?? notes.txt')
  })

  it("stops when the parent has edits in the child's files", async () => {
    commit(childPath, 'a.txt', 'chat version\n')
    writeFileSync(path.join(parentPath, 'a.txt'), 'edited, not committed\n')
    expect(await mergeWorktreeIntoParent({ childPath, parentPath })).toEqual({
      ok: false,
      reason: 'parent-dirty',
      detail: 'a.txt'
    })
  })

  it('an untracked folder clashes with files inside it', () => {
    expect(clashingEdits(['docs/', 'x.ts'], ['docs/a.md', 'y.ts'])).toEqual(['docs/'])
  })

  it('"Commit and merge" commits the child\'s edits first', async () => {
    writeFileSync(path.join(childPath, 'loose.txt'), 'not committed\n')
    expect(
      await mergeWorktreeIntoParent({ childPath, parentPath, commitMessage: 'tidy the readme' })
    ).toMatchObject({ ok: true, commits: 1 })
    expect(git(parentPath, 'log', '-1', '--format=%s')).toBe('tidy the readme')
  })
})

describe('previewWorktreeMerge', () => {
  it('lists the commits, files and lines a merge brings', async () => {
    commit(childPath, 'b.txt', 'one\ntwo\n')
    commit(childPath, 'a.txt', 'changed\n')
    writeFileSync(path.join(childPath, 'loose.txt'), 'draft\n')
    const preview = await previewWorktreeMerge({ childPath, parentPath })
    expect(preview).toMatchObject({
      ok: true,
      parentBranch: 'main',
      childBranch: 'main-chat-ab12',
      commitCount: 2,
      fileCount: 2,
      added: 3,
      removed: 1,
      childEdits: ['loose.txt'],
      childEditCount: 1,
      parentClash: [],
      conflicts: []
    })
    if (!preview.ok) {
      throw new Error('expected a preview')
    }
    expect(preview.commits.map((entry) => entry.subject)).toEqual(['edit a.txt', 'edit b.txt'])
    expect(preview.files).toEqual([
      { path: 'a.txt', status: 'modified', added: 1, removed: 1 },
      { path: 'b.txt', status: 'added', added: 2, removed: 0 }
    ])
    expect(preview.compare.mergeBase).toBe(git(parentPath, 'rev-parse', 'main'))
  })

  it('names clashing files and parent edits in the way', async () => {
    commit(childPath, 'a.txt', 'chat version\n')
    commit(parentPath, 'a.txt', 'main version\n')
    writeFileSync(path.join(parentPath, 'a.txt'), 'and edited\n')
    expect(await previewWorktreeMerge({ childPath, parentPath })).toMatchObject({
      ok: true,
      conflicts: ['a.txt'],
      parentClash: ['a.txt']
    })
  })

  it('says when there is nothing to merge', async () => {
    expect(await previewWorktreeMerge({ childPath, parentPath })).toEqual({
      ok: false,
      reason: 'nothing'
    })
  })
})

describe('cleaning up after a child', () => {
  it('drops a branch only once the parent holds its last commit, unless forced', async () => {
    commit(childPath, 'b.txt', 'from the chat\n')
    git(parentPath, 'worktree', 'remove', childPath)
    const args = { repoPath: parentPath, branch: 'main-chat-ab12', into: 'main' }
    expect(await dropChildBranch(args)).toEqual({ dropped: false })
    expect(git(parentPath, 'branch', '--list', 'main-chat-ab12')).not.toBe('')
    git(parentPath, 'merge', '-q', '--ff-only', 'main-chat-ab12')
    expect(await dropChildBranch(args)).toEqual({ dropped: true })
    expect(git(parentPath, 'branch', '--list', 'main-chat-ab12')).toBe('')
  })

  it('throws work away only when forced', async () => {
    commit(childPath, 'b.txt', 'unwanted\n')
    git(parentPath, 'worktree', 'remove', childPath)
    expect(
      await dropChildBranch({ repoPath: parentPath, branch: 'main-chat-ab12', force: true })
    ).toEqual({ dropped: true })
  })

  it('commits every uncommitted file', async () => {
    writeFileSync(path.join(childPath, 'one.txt'), 'one\n')
    writeFileSync(path.join(childPath, 'two.txt'), 'two\n')
    expect(await commitAllIn({ path: childPath, message: 'landing copy' })).toEqual({
      ok: true,
      files: 2
    })
    expect(git(childPath, 'log', '-1', '--format=%s')).toBe('landing copy')
    expect(git(childPath, 'status', '--porcelain')).toBe('')
  })
})
