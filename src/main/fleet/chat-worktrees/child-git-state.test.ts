import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { childGitState, childGitStates } from './child-git-state'

const git = (cwd: string, ...args: string[]): string =>
  execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()

function commit(cwd: string, file: string, text: string): void {
  writeFileSync(path.join(cwd, file), text)
  git(cwd, 'add', file)
  git(cwd, 'commit', '-q', '-m', `edit ${file}`)
}

function makeRepo(dir: string): void {
  execFileSync('git', ['init', '-q', '-b', 'main', dir])
  git(dir, 'config', 'user.email', 'test@example.com')
  git(dir, 'config', 'user.name', 'Test')
  git(dir, 'config', 'commit.gpgsign', 'false')
  commit(dir, 'a.txt', 'one\n')
}

let root = ''
let parentPath = ''
let childPath = ''

beforeEach(() => {
  root = mkdtempSync(path.join(os.tmpdir(), 'forca-child-state-'))
  parentPath = path.join(root, 'repo')
  childPath = path.join(root, 'child')
  makeRepo(parentPath)
  git(parentPath, 'worktree', 'add', '-q', '-b', 'fix-login', childPath)
})

describe('childGitState', () => {
  it('counts commits the parent lacks and files not committed', async () => {
    commit(childPath, 'b.txt', 'two\n')
    commit(childPath, 'c.txt', 'three\n')
    writeFileSync(path.join(childPath, 'd.txt'), 'draft\n')
    // Work on the parent meanwhile does not count as the child's.
    commit(parentPath, 'e.txt', 'main moved\n')
    expect(await childGitState({ id: 'c', path: childPath, parentPath })).toEqual({
      git: true,
      commits: 2,
      edits: 1,
      againstParent: true
    })
  })

  it('counts against the base branch for a child in another repo', async () => {
    const otherPath = path.join(root, 'other')
    makeRepo(otherPath)
    const otherChild = path.join(root, 'other-child')
    git(otherPath, 'worktree', 'add', '-q', '-b', 'landing-copy', otherChild)
    commit(otherChild, 'copy.md', 'hello\n')
    expect(await childGitState({ id: 'o', path: otherChild, parentPath, baseRef: 'main' })).toEqual(
      { git: true, commits: 1, edits: 0, againstParent: false }
    )
  })

  it('says a plain folder is not git, and answers for every child by id', async () => {
    const folder = path.join(root, 'notes')
    mkdirSync(folder)
    writeFileSync(path.join(folder, 'ideas.md'), '# ideas\n')
    expect(
      await childGitStates([
        { id: 'f', path: folder, parentPath },
        { id: 'c', path: childPath, parentPath }
      ])
    ).toEqual({
      f: { git: false, commits: 0, edits: 0, againstParent: false },
      c: { git: true, commits: 0, edits: 0, againstParent: true }
    })
  })
})
