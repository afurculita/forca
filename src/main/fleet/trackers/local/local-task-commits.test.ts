import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { localTaskCommits } from './local-task-commits'

const dir = mkdtempSync(path.join(os.tmpdir(), 'forca-task-commits-'))
const git = (...args: string[]) =>
  execFileSync('git', args, {
    cwd: dir,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Ann',
      GIT_AUTHOR_EMAIL: 'ann@example.com',
      GIT_COMMITTER_NAME: 'Ann',
      GIT_COMMITTER_EMAIL: 'ann@example.com'
    }
  })
const commit = (message: string) => {
  writeFileSync(path.join(dir, 'f.txt'), message)
  git('add', '.')
  git('commit', '-q', '--no-gpg-sign', '-m', message)
}

git('init', '-q', '-b', 'main')
commit('feat: one\n\nTask: LOCAL-3')
commit('feat: six\n\nTask: FOR-3')
commit('feat: seven\n\nTask: FOR-31')
commit('feat: two\n\nTask: LOCAL-30')
commit('fix: three\n\nMentions LOCAL-3 but has no Task line.')
commit('fix: four\n\nTask: LOCAL-3, LOCAL-4')
git('checkout', '-q', '-b', 'side')
commit('feat: five\n\nTask: LOCAL-3')
git('checkout', '-q', 'main')

const repo = { path: dir }

afterAll(() => rmSync(dir, { recursive: true, force: true }))

describe('a Local task commits', () => {
  it('lists commits naming the task on a Task line, branch-only ones last', async () => {
    const found = await localTaskCommits(repo, ['LOCAL-3'])
    expect(found.head).toBe('main')
    expect(found.commits.map((c) => [c.subject, c.branch])).toEqual([
      ['fix: four', null],
      ['feat: one', null],
      ['feat: five', 'side']
    ])
    expect(found.commits[0]).toMatchObject({ author: 'Ann' })
    expect(found.commits[0].shortHash.length).toBeGreaterThanOrEqual(7)
    // f.txt holds the 3-line message: the first commit adds it, the rest change 2 lines (--numstat).
    expect(found.commits.map((c) => [c.added, c.removed])).toEqual([
      [2, 2],
      [3, 0],
      [2, 2]
    ])
    expect([found.added, found.removed]).toEqual([7, 4])
  })

  it('finds commits under every name of the task: the new key and LOCAL', async () => {
    const found = await localTaskCommits(repo, ['FOR-3', 'LOCAL-3'])
    expect(found.commits.map((c) => c.subject)).toEqual([
      'fix: four',
      'feat: six',
      'feat: one',
      'feat: five'
    ])
  })

  it('finds the same commits after a rebase rewrites their hashes', async () => {
    const before = (await localTaskCommits(repo, ['LOCAL-4'])).commits[0].hash
    // Like a rebase: same message and author date, new committer date, so a new hash; the
    // branch `side` still holds the old copy.
    execFileSync('git', ['commit', '-q', '--amend', '--no-gpg-sign', '--no-edit'], {
      cwd: dir,
      env: { ...process.env, GIT_COMMITTER_DATE: '2030-01-01T00:00:00' }
    })
    const after = (await localTaskCommits(repo, ['LOCAL-4'])).commits
    expect(after).toHaveLength(1)
    expect(after[0].hash).not.toBe(before)
  })

  it('gives an empty list for a folder with no git history', async () => {
    const empty = mkdtempSync(path.join(os.tmpdir(), 'forca-task-commits-empty-'))
    const found = await localTaskCommits({ path: empty }, ['LOCAL-1'])
    expect(found.commits).toEqual([])
    rmSync(empty, { recursive: true, force: true })
  })
})
