import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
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

const { localKeysFor, localKeysOf, setLocalPrefix } = await import('./local-task-keys')
const { readTrackersConfig, setLocalStoreKind } = await import('../tracker-config-store')

let root = ''
let forca: Repo
let fork: Repo
let avocabo: Repo

function project(id: string, name: string): Repo {
  return { id, path: join(root, id), displayName: name, badgeColor: 'blue', addedAt: 0 }
}

const tasksDir = (repo: Repo) => join(repo.path, '.orca', 'tasks')

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'local-keys-'))
  home.dir = join(root, 'home')
  forca = project('forca', 'Forca')
  fork = project('fork', 'Forca fork')
  avocabo = project('avocabo', 'Avocabo')
  for (const repo of [forca, fork, avocabo]) {
    await mkdir(repo.path, { recursive: true })
  }
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

describe('local task keys', () => {
  it('gives each project a unique default and saves it, so it never changes', async () => {
    const keys = await localKeysOf([forca, fork, avocabo])
    expect([...keys.values()].map((k) => k.prefix)).toEqual(['FOR', 'FORC', 'AVO'])
    // A new project named like an old one does not take its prefix.
    const later = project('forca2', 'Forca')
    expect((await localKeysFor(later, [later, forca, fork, avocabo])).prefix).toBe('FORCA')
    expect((await readTrackersConfig()).localKeys.forca).toEqual({ prefix: 'FOR', old: [] })
  })

  it('lets projects that already have tasks pick first', async () => {
    const foreman = project('foreman', 'foreman')
    await mkdir(foreman.path, { recursive: true })
    await mkdir(tasksDir(forca), { recursive: true })
    const keys = await localKeysOf([foreman, forca])
    expect(keys.get('forca')?.prefix).toBe('FOR')
    expect(keys.get('foreman')?.prefix).toBe('FORE')
  })

  it('writes project.json into an existing task folder, and that file wins', async () => {
    await mkdir(tasksDir(avocabo), { recursive: true })
    await localKeysOf([forca, avocabo])
    const file = join(tasksDir(avocabo), 'project.json')
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ prefix: 'AVO', old: [] })
    // A clone pulled a new prefix from git.
    await writeFile(file, JSON.stringify({ prefix: 'AV', old: ['AVO'] }))
    expect(await localKeysFor(avocabo, [forca, avocabo])).toEqual({ prefix: 'AV', old: ['AVO'] })
    expect((await readTrackersConfig()).localKeys.avocabo).toEqual({ prefix: 'AV', old: ['AVO'] })
  })

  it('keeps app data projects out of their folder', async () => {
    await setLocalStoreKind(forca.id, 'app')
    await mkdir(tasksDir(forca), { recursive: true })
    await localKeysOf([forca])
    await expect(readFile(join(tasksDir(forca), 'project.json'), 'utf8')).rejects.toThrow()
  })

  it('changes a prefix, keeping the old one, and refuses one another project uses', async () => {
    await mkdir(tasksDir(avocabo), { recursive: true })
    const repos = [forca, fork, avocabo]
    expect(await setLocalPrefix(avocabo, repos, 'avc')).toEqual({ prefix: 'AVC', old: ['AVO'] })
    expect(await setLocalPrefix(avocabo, repos, 'AVO')).toEqual({ prefix: 'AVO', old: ['AVC'] })
    const onFile = JSON.parse(await readFile(join(tasksDir(avocabo), 'project.json'), 'utf8'))
    expect(onFile).toEqual({ prefix: 'AVO', old: ['AVC'] })
    await expect(setLocalPrefix(avocabo, repos, 'FORC')).rejects.toThrow(/Forca fork/)
    await expect(setLocalPrefix(avocabo, repos, 'local')).rejects.toThrow(/LOCAL already/)
  })
})
