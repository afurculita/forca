import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import type { Repo } from '../../../../shared/repository/repo-types'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as NodeOs from 'node:os'

const home = vi.hoisted(() => ({ dir: '' }))
vi.mock('node:os', async (importOriginal) => {
  const actual = await importOriginal<typeof NodeOs>()
  return { ...actual, homedir: () => home.dir }
})

const {
  addGoalLog,
  assignGoalProjects,
  goalsNeedProjects,
  listGoals,
  moveProjectGoals,
  removeGoal,
  saveGoal,
  settleGoalFolders
} = await import('./goal-store')

const noRepos = () => []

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
    expect(await listGoals(noRepos)).toMatchObject([
      { kind: 'plan', projectId: null, featureId: null }
    ])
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
    expect(await assignGoalProjects(noRepos, projectsOf)).toBe(1)
    expect((await listGoals(noRepos)).map((g) => g.projectId)).toEqual(['forca', null, null])
    expect(await goalsNeedProjects()).toBe(false)
    // Once only: later runs change nothing.
    expect(await assignGoalProjects(noRepos, new Map([['two', new Set(['avocabo'])]]))).toBe(0)
    expect(JSON.parse(await readFile(goalsFile(), 'utf8')).version).toBe(2)
  })

  it('puts a plan in a feature of its project, and refuses one from another project', async () => {
    const feature = await saveGoal(noRepos, {
      name: 'Search',
      kind: 'feature',
      projectId: 'avocabo'
    })
    const plan = await saveGoal(noRepos, {
      name: 'Search v2',
      projectId: 'avocabo',
      featureId: feature.id
    })
    expect(plan).toMatchObject({ kind: 'plan', featureId: feature.id })
    await expect(
      saveGoal(noRepos, { name: 'Other', projectId: 'forca', featureId: feature.id })
    ).rejects.toThrow(/belongs to another project/)
    await expect(saveGoal(noRepos, { name: 'Nested', featureId: plan.id })).rejects.toThrow(
      /does not exist/
    )
  })

  it('keeps a feature approved and with no feature of its own', async () => {
    const feature = await saveGoal(noRepos, {
      name: 'Billing',
      kind: 'feature',
      approval: 'draft',
      featureId: 'x'
    })
    expect(feature).toMatchObject({ approval: 'approved', featureId: null })
  })

  it('refuses to make a feature with plans into a plan; removing it frees the plans', async () => {
    const feature = await saveGoal(noRepos, { name: 'Search', kind: 'feature' })
    const plan = await saveGoal(noRepos, { name: 'Search v2', featureId: feature.id })
    await expect(saveGoal(noRepos, { id: feature.id, kind: 'plan' })).rejects.toThrow(
      /Move them out/
    )
    await removeGoal(noRepos, feature.id)
    expect((await listGoals(noRepos)).find((g) => g.id === plan.id)?.featureId).toBeNull()
  })

  it('lets only the person approve a draft plan', async () => {
    const plan = await saveGoal(noRepos, { name: 'Keys', approval: 'draft' })
    const agent = { byPerson: false }
    await expect(saveGoal(noRepos, { id: plan.id, approval: 'approved' }, agent)).rejects.toThrow(
      /Only the person approves a plan/
    )
    await expect(saveGoal(noRepos, { id: plan.id, kind: 'feature' }, agent)).rejects.toThrow(
      /cannot become a feature/
    )
    // An agent may still edit the draft, and ask again after a send-back.
    await saveGoal(noRepos, { id: plan.id, sentBack: 'Split phase 2' })
    expect(
      await saveGoal(noRepos, { id: plan.id, approval: 'draft', sentBack: null }, agent)
    ).toMatchObject({
      approval: 'draft',
      sentBack: null
    })
    expect(await saveGoal(noRepos, { id: plan.id, name: 'Keys v2' }, agent)).toMatchObject({
      name: 'Keys v2'
    })
    expect(await saveGoal(noRepos, { id: plan.id, approval: 'approved' })).toMatchObject({
      approval: 'approved'
    })
    // Once approved, an agent's saves go through as before.
    expect(
      await saveGoal(noRepos, { id: plan.id, approval: 'approved', done: true }, agent)
    ).toMatchObject({
      done: true
    })
  })
})

describe('goal store: the log', () => {
  it('adds notes in time order, keeps them through saves, and refuses a missing goal', async () => {
    const goal = await saveGoal(noRepos, { name: 'Search', kind: 'feature' })
    await addGoalLog(noRepos, goal.id, [
      { body: 'Later', author: 'me', at: '2025-04-01T00:00:00.000Z' }
    ])
    const { added } = await addGoalLog(noRepos, goal.id, [
      { body: 'Earlier', author: 'ana', at: '2025-03-01T00:00:00.000Z' }
    ])
    expect(added).toMatchObject([{ body: 'Earlier', author: 'ana' }])
    await saveGoal(noRepos, { id: goal.id, name: 'Search v2' })
    const [saved] = await listGoals(noRepos)
    expect(saved.log.map((e) => e.body)).toEqual(['Earlier', 'Later'])
    // A dated note moves the last change only forward.
    expect(saved.updatedAt >= '2025-04-01T00:00:00.000Z').toBe(true)
    await expect(addGoalLog(noRepos, 'g-missing', [{ body: 'x', author: 'me' }])).rejects.toThrow(
      /no longer exists/
    )
  })

  it('reads a hand-edited log: drops broken notes and sorts the rest', async () => {
    await mkdir(join(home.dir, '.orca', 'fleet-trackers'), { recursive: true })
    const log = [
      { id: 'b', body: 'Second', createdAt: '2025-02-01T00:00:00.000Z' },
      { id: 'a', body: 'First', author: 'ana', createdAt: '2025-01-01T00:00:00.000Z' },
      { id: 'c', body: '' },
      'junk'
    ]
    await writeFile(
      goalsFile(),
      JSON.stringify({ version: 2, goals: [{ id: 'g1', name: 'Old', log }] })
    )
    const [goal] = await listGoals(noRepos)
    expect(goal.log.map((e) => [e.id, e.author])).toEqual([
      ['a', 'ana'],
      ['b', 'unknown']
    ])
  })
})

describe('goal store: goals in the project folder', () => {
  const avo = (): Repo => ({
    id: 'avo',
    path: join(home.dir, 'avocabo'),
    displayName: 'Avocabo',
    badgeColor: 'blue',
    addedAt: 0
  })
  const repos = () => [avo()]
  const goalsDir = () => join(avo().path, '.orca', 'tasks', 'goals')
  const tricky = 'Body with a <!-- orca:comment {"id":"x"} --> marker\n\nand two paragraphs'

  it('moves project goals out of goals.json once, losing nothing, and reads them back', async () => {
    await mkdir(join(home.dir, '.orca', 'fleet-trackers'), { recursive: true })
    const log = [{ id: 'l1', author: 'ana', body: tricky, createdAt: '2025-01-01T00:00:00.000Z' }]
    const goals = [
      { id: 'g-avo', name: 'Billing', kind: 'feature', projectId: 'avo', description: tricky, log },
      { id: 'g-all', name: 'Everywhere', projectId: null },
      { id: 'g-gone', name: 'Elsewhere', projectId: 'gone' }
    ]
    await writeFile(goalsFile(), JSON.stringify({ version: 2, goals }))
    const before = await listGoals(repos)

    expect(await settleGoalFolders(repos)).toBe(1)
    expect(await readdir(goalsDir())).toEqual(['billing-g-avo.md'])
    const left = JSON.parse(await readFile(goalsFile(), 'utf8')).goals.map(
      (g: { id: string }) => g.id
    )
    expect(left).toEqual(['g-all', 'g-gone'])
    const after = await listGoals(repos)
    const byId = (list: typeof after) => [...list].sort((a, b) => a.id.localeCompare(b.id))
    expect(byId(after)).toEqual(byId(before))
    expect(after.find((g) => g.id === 'g-avo')).toMatchObject({
      projectId: 'avo',
      description: tricky,
      log: [{ body: tricky, author: 'ana' }]
    })
    expect(await settleGoalFolders(repos)).toBe(0)
  })

  it('renames, removes and follows the project when its tasks move', async () => {
    const goal = await saveGoal(repos, { name: 'Search', kind: 'feature', projectId: 'avo' })
    await addGoalLog(repos, goal.id, [{ body: 'Shipped', author: 'me' }])
    await saveGoal(repos, { id: goal.id, name: 'Search v2' })
    expect(await readdir(goalsDir())).toEqual([`search-v2-${goal.id}.md`])

    const folder = {
      kind: 'repo' as const,
      folder: '.orca/tasks',
      dir: join(avo().path, '.orca', 'tasks')
    }
    expect(await moveProjectGoals('avo', folder, { kind: 'app' })).toBe(1)
    expect(await readdir(goalsDir())).toEqual([])
    expect(await listGoals(noRepos)).toMatchObject([{ id: goal.id, log: [{ body: 'Shipped' }] }])
    expect(await moveProjectGoals('avo', { kind: 'app' }, folder)).toBe(1)
    expect(JSON.parse(await readFile(goalsFile(), 'utf8')).goals).toEqual([])

    await removeGoal(repos, goal.id)
    expect(await readdir(goalsDir())).toEqual([])
    expect(await listGoals(repos)).toEqual([])
  })
})
