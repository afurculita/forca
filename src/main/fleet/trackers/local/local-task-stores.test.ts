import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { folderTaskStore } from './local-task-stores'
import { newLocalTask } from './local-task-patch'

const NOW = '2026-12-17T12:00:00.000Z'
let dir: string | null = null

afterEach(async () => {
  if (dir) {
    await rm(dir, { recursive: true, force: true })
    dir = null
  }
})

describe('folderTaskStore', () => {
  it('saves many tasks in one write and removes tasks with their files', async () => {
    dir = await mkdtemp(join(tmpdir(), 'local-tasks-'))
    const store = folderTaskStore(join(dir, '.orca', 'tasks'))
    await store.write(() => ({
      save: [
        newLocalTask(1, 'One', NOW),
        newLocalTask(2, 'Two', NOW),
        newLocalTask(3, 'Three', NOW)
      ],
      result: null
    }))
    expect((await store.list()).map((task) => task.id)).toEqual([1, 2, 3])
    await store.write(() => ({ remove: [1, 3], result: null }))
    expect((await store.list()).map((task) => task.title)).toEqual(['Two'])
    expect(await readdir(join(dir, '.orca', 'tasks'))).toEqual(['2-two.md'])
  })
})
