import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as NodeOs from 'node:os'
import type { Repo } from '../../../../shared/repository/repo-types'

const home = vi.hoisted(() => ({ dir: '' }))
vi.mock('node:os', async (importOriginal) => {
  const actual = await importOriginal<typeof NodeOs>()
  return { ...actual, homedir: () => home.dir }
})

const { changeLocalStore } = await import('./local-store-change')
const { appDataTaskStore } = await import('./local-task-stores')
const { readTrackersConfig } = await import('../tracker-config-store')
const { newLocalTask } = await import('./local-task-patch')
const { placeFor } = await import('./local-task-place')

const NOW = '2026-12-17T12:00:00.000Z'
let root = ''
let repo: Repo
let other: Repo

function project(id: string, path: string): Repo {
  return { id, path, displayName: id, badgeColor: 'blue', addedAt: 0 }
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'local-store-'))
  home.dir = join(root, 'home')
  repo = project('avocabo', join(root, 'avocabo'))
  other = project('other', join(root, 'other'))
  await mkdir(repo.path, { recursive: true })
  await appDataTaskStore(repo.id).write(() => ({
    save: [newLocalTask(1, 'One', NOW), newLocalTask(2, 'Two', NOW)],
    result: null
  }))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe('placeFor', () => {
  it("defaults to the project's own .orca/tasks folder", async () => {
    const place = await placeFor(other, await readTrackersConfig())
    expect(place).toEqual({
      kind: 'repo',
      folder: '.orca/tasks',
      dir: join(other.path, '.orca/tasks')
    })
  })

  it('keeps a project that already has tasks in the app data folder there', async () => {
    expect(await placeFor(repo, await readTrackersConfig())).toEqual({ kind: 'app' })
  })

  it('remembers app data once chosen, even with no tasks there', async () => {
    await changeLocalStore(other, [other], 'app', null)
    expect(await placeFor(other, await readTrackersConfig())).toEqual({ kind: 'app' })
  })
})

describe('changeLocalStore', () => {
  it('moves the tasks into the chosen folder, saved relative to the project', async () => {
    const move = await changeLocalStore(repo, [repo, other], 'repo', join(repo.path, 'docs/tasks'))
    expect(move).toEqual({ moved: 2, leftBehind: 0, found: 0, folder: 'docs/tasks' })
    expect(await readdir(join(repo.path, 'docs/tasks'))).toEqual(['1-one.md', '2-two.md'])
    expect(await appDataTaskStore(repo.id).list()).toEqual([])
    const config = await readTrackersConfig()
    expect(config.localStores[repo.id]).toBe('repo')
    expect(config.localFolders[repo.id]).toBe('docs/tasks')
  })

  it('moves them back to app data', async () => {
    await changeLocalStore(repo, [repo], 'repo', null)
    const move = await changeLocalStore(repo, [repo], 'app', null)
    expect(move).toMatchObject({ moved: 2, folder: null })
    expect((await appDataTaskStore(repo.id).list()).length).toBe(2)
    expect((await readTrackersConfig()).localFolders[repo.id]).toBeUndefined()
  })

  it('leaves both sets alone when the folder already has tasks', async () => {
    const dir = join(repo.path, '.orca/tasks')
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, '7-cloned.md'), '---\nid: 7\ntitle: "Cloned"\n---\n')
    const move = await changeLocalStore(repo, [repo], 'repo', '.orca/tasks')
    expect(move).toEqual({ moved: 0, leftBehind: 2, found: 1, folder: '.orca/tasks' })
    expect((await appDataTaskStore(repo.id).list()).length).toBe(2)
  })

  it('refuses a folder of other numbered notes, the project folder, or a shared folder', async () => {
    const notes = join(repo.path, 'notes')
    await mkdir(notes, { recursive: true })
    await writeFile(join(notes, '01-intro.md'), '# Intro\n')
    await expect(changeLocalStore(repo, [repo], 'repo', notes)).rejects.toThrow(/named like tasks/)
    await expect(changeLocalStore(repo, [repo], 'repo', '.')).rejects.toThrow(/project folder/)
    const shared = join(root, 'shared-tasks')
    await changeLocalStore(other, [repo, other], 'repo', shared)
    await expect(changeLocalStore(repo, [repo, other], 'repo', shared)).rejects.toThrow(
      /other keeps its tasks/
    )
  })
})
