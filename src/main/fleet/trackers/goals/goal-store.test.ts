import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as NodeOs from 'node:os'

const home = vi.hoisted(() => ({ dir: '' }))
vi.mock('node:os', async (importOriginal) => {
  const actual = await importOriginal<typeof NodeOs>()
  return { ...actual, homedir: () => home.dir }
})

const { assignGoalProjects, goalsNeedProjects, listGoals, removeGoal, saveGoal } =
  await import('./goal-store')

const goalsFile = () => join(home.dir, '.orca', 'fleet-trackers', 'goals.json')

beforeEach(async () => {
  home.dir = await mkdtemp(join(tmpdir(), 'goal-store-'))
})

afterEach(async () => {
  await rm(home.dir, { recursive: true, force: true })
})

describe('goal store: plans and features', () => {
  it('reads goals from before features as plans for every project', async () => {
    await mkdir(join(home.dir, '.orca', 'fleet-trackers'), { recursive: true })
    await writeFile(goalsFile(), JSON.stringify({ version: 1, goals: [{ id: 'g1', name: 'Old' }] }))
    expect(await listGoals()).toMatchObject([{ kind: 'plan', projectId: null, featureId: null }])
    expect(await goalsNeedProjects()).toBe(true)
  })

  it('gives old goals their one project once, and leaves mixed ones for every project', async () => {
    await mkdir(join(home.dir, '.orca', 'fleet-trackers'), { recursive: true })
    const goals = [
      { id: 'one', name: 'One' },
      { id: 'two', name: 'Two' },
      { id: 'none', name: 'None' }
    ]
    await writeFile(goalsFile(), JSON.stringify({ version: 1, goals }))
    const projectsOf = new Map([
      ['one', new Set(['forca'])],
      ['two', new Set(['forca', 'avocabo'])]
    ])
    expect(await assignGoalProjects(projectsOf)).toBe(1)
    expect((await listGoals()).map((g) => g.projectId)).toEqual(['forca', null, null])
    expect(await goalsNeedProjects()).toBe(false)
    // Once only: later runs change nothing.
    expect(await assignGoalProjects(new Map([['two', new Set(['avocabo'])]]))).toBe(0)
    expect(JSON.parse(await readFile(goalsFile(), 'utf8')).version).toBe(2)
  })

  it('puts a plan in a feature of its project, and refuses one from another project', async () => {
    const feature = await saveGoal({ name: 'Search', kind: 'feature', projectId: 'avocabo' })
    const plan = await saveGoal({ name: 'Search v2', projectId: 'avocabo', featureId: feature.id })
    expect(plan).toMatchObject({ kind: 'plan', featureId: feature.id })
    await expect(
      saveGoal({ name: 'Other', projectId: 'forca', featureId: feature.id })
    ).rejects.toThrow(/belongs to another project/)
    await expect(saveGoal({ name: 'Nested', featureId: plan.id })).rejects.toThrow(/does not exist/)
  })

  it('keeps a feature approved and with no feature of its own', async () => {
    const feature = await saveGoal({
      name: 'Billing',
      kind: 'feature',
      approval: 'draft',
      featureId: 'x'
    })
    expect(feature).toMatchObject({ approval: 'approved', featureId: null })
  })

  it('refuses to make a feature with plans into a plan; removing it frees the plans', async () => {
    const feature = await saveGoal({ name: 'Search', kind: 'feature' })
    const plan = await saveGoal({ name: 'Search v2', featureId: feature.id })
    await expect(saveGoal({ id: feature.id, kind: 'plan' })).rejects.toThrow(/Move them out/)
    await removeGoal(feature.id)
    expect((await listGoals()).find((g) => g.id === plan.id)?.featureId).toBeNull()
  })

  it('lets only the person approve a draft plan', async () => {
    const plan = await saveGoal({ name: 'Keys', approval: 'draft' })
    const agent = { byPerson: false }
    await expect(saveGoal({ id: plan.id, approval: 'approved' }, agent)).rejects.toThrow(
      /Only the person approves a plan/
    )
    await expect(saveGoal({ id: plan.id, kind: 'feature' }, agent)).rejects.toThrow(
      /cannot become a feature/
    )
    // An agent may still edit the draft, and ask again after a send-back.
    await saveGoal({ id: plan.id, sentBack: 'Split phase 2' })
    expect(await saveGoal({ id: plan.id, approval: 'draft', sentBack: null }, agent)).toMatchObject(
      {
        approval: 'draft',
        sentBack: null
      }
    )
    expect(await saveGoal({ id: plan.id, name: 'Keys v2' }, agent)).toMatchObject({
      name: 'Keys v2'
    })
    expect(await saveGoal({ id: plan.id, approval: 'approved' })).toMatchObject({
      approval: 'approved'
    })
    // Once approved, an agent's saves go through as before.
    expect(await saveGoal({ id: plan.id, approval: 'approved', done: true }, agent)).toMatchObject({
      done: true
    })
  })
})
