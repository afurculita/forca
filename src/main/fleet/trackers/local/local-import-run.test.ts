import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as NodeOs from 'node:os'

const home = vi.hoisted(() => ({ dir: '' }))
vi.mock('node:os', async (importOriginal) => {
  const actual = await importOriginal<typeof NodeOs>()
  return { ...actual, homedir: () => home.dir }
})

const { runLocalImport } = await import('./local-import-run')
const { appDataTaskStore } = await import('./local-task-stores')
const { listGoals, saveGoal } = await import('../goals/goal-store')

beforeEach(async () => {
  home.dir = await mkdtemp(join(tmpdir(), 'import-run-'))
})

afterEach(async () => {
  await rm(home.dir, { recursive: true, force: true })
})

const run = (over: Partial<Parameters<typeof runLocalImport>[0]>) =>
  runLocalImport({
    sourceId: 'avo',
    items: [],
    features: [],
    dryRun: false,
    store: appDataTaskStore('avo'),
    keys: { prefix: 'AVO', old: [] },
    ownerOf: () => null,
    author: 'me',
    ...over
  })

describe('import with features', () => {
  it('makes the file features, then puts tasks in them; a second run reuses them', async () => {
    await saveGoal({ name: 'Billing', kind: 'feature', projectId: 'avo' })
    const file = {
      features: [{ key: 'f-search', name: 'Search' }, { name: 'billing' }],
      items: [
        { title: 'Index words', feature: 'f-search' },
        { title: 'Invoices', feature: 'Billing' }
      ]
    }
    const dry = await run({ ...file, dryRun: true })
    expect(dry.features).toEqual([
      { name: 'Search', created: true },
      { name: 'billing', created: false }
    ])
    expect((await listGoals()).map((g) => g.name)).toEqual(['Billing'])

    const done = await run(file)
    expect(done.tasks.map((t) => t.key)).toEqual(['AVO-1', 'AVO-2'])
    const goals = await listGoals()
    const search = goals.find((g) => g.name === 'Search')
    expect(search).toMatchObject({ kind: 'feature', projectId: 'avo' })
    const tasks = await appDataTaskStore('avo').list()
    expect(tasks.map((t) => t.goal)).toEqual([search?.id, goals[0].id])

    const again = await run(file)
    expect(again.features.every((f) => !f.created)).toBe(true)
    expect((await listGoals()).filter((g) => g.name === 'Search')).toHaveLength(1)
  })

  it('saves nothing, features included, when a task is wrong', async () => {
    await expect(
      run({
        features: [{ name: 'Search' }],
        items: [{ title: 'A', feature: 'Nope' }]
      })
    ).rejects.toThrow(/no feature "Nope"/)
    expect(await listGoals()).toEqual([])
  })

  it('needs a goal and a feature to agree', async () => {
    const feature = await saveGoal({ name: 'Search', kind: 'feature', projectId: 'avo' })
    await saveGoal({ name: 'Round two', projectId: 'avo', featureId: feature.id })
    await saveGoal({ name: 'Loose', projectId: 'avo' })
    const result = await run({
      dryRun: true,
      items: [{ title: 'Ok', goal: 'Round two', feature: 'Search' }]
    })
    expect(result.tasks).toHaveLength(1)
    await expect(
      run({ dryRun: true, items: [{ title: 'Bad', goal: 'Loose', feature: 'Search' }] })
    ).rejects.toThrow(/not a plan in feature/)
  })
})
