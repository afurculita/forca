import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as NodeOs from 'node:os'
import type { FleetTaskSummary } from '../../../../shared/fleet/trackers/tracker-types'

const home = vi.hoisted(() => ({ dir: '' }))
vi.mock('node:os', async (importOriginal) => {
  const actual = await importOriginal<typeof NodeOs>()
  return { ...actual, homedir: () => home.dir }
})

const fake = vi.hoisted(() => ({
  tasks: [] as FleetTaskSummary[],
  goals: [] as { id: string; name: string; kind: string; approval: string; done: boolean }[],
  saveGoal: vi.fn(async (_repos: unknown, input: { id: string; done: boolean }) => input),
  update: vi.fn(async () => ({})),
  addComment: vi.fn(async () => ({}))
}))
vi.mock('../overview/fleet-overview', () => ({
  localProjects: async () => [{ id: 'repo', label: 'Repo', tasks: fake.tasks }],
  fleetGoals: async () => fake.goals
}))
vi.mock('../goals/goal-store', () => ({ saveGoal: fake.saveGoal }))
vi.mock('../tracker-service', () => ({
  trackerAdapter: async () => ({
    fields: async () => ({
      statuses: [
        { id: 'todo', label: 'To do', category: 'todo' },
        { id: 'doing', label: 'In progress', category: 'doing' },
        { id: 'done', label: 'Done', category: 'done' }
      ]
    }),
    update: fake.update,
    addComment: fake.addComment
  })
}))

const { runTidy, undoTidy, STALE_COMMENT } = await import('./tidy-run')
const { takeUnshownReceipts } = await import('./tidy-store')

const task = (
  id: string,
  category: 'todo' | 'doing' | 'done',
  goalId: string | null,
  chats: string[] = []
) =>
  ({
    ref: { adapter: 'local', sourceId: 'repo', id },
    key: `FOR-${id}`,
    title: `Task ${id}`,
    status: { id: category, label: category, category },
    assignee: null,
    labels: [],
    priority: null,
    due: null,
    url: null,
    createdAt: null,
    updatedAt: '2026-12-01T00:00:00Z',
    planning: { goalId, blockedReason: null, waitsOn: [], cameFrom: null, chats, blocked: false }
  }) satisfies FleetTaskSummary

const repos = () => []
const NOW = Date.parse('2026-12-03T00:00:00Z')

beforeEach(async () => {
  home.dir = await mkdtemp(join(tmpdir(), 'tidy-'))
  fake.goals = [{ id: 'g-1', name: 'Keys', kind: 'plan', approval: 'approved', done: false }]
  fake.tasks = [task('1', 'done', 'g-1'), task('2', 'doing', null, ['ended-chat'])]
  vi.clearAllMocks()
})

afterEach(async () => {
  await rm(home.dir, { recursive: true, force: true })
})

describe('runTidy', () => {
  it('closes finished plans and sends back stale tasks, each with a receipt shown once', async () => {
    expect(await runTidy(repos, () => false, NOW)).toEqual({ plansClosed: 1, tasksReset: 1 })
    expect(fake.saveGoal).toHaveBeenCalledWith(repos, { id: 'g-1', done: true })
    const system = { actor: { type: 'system' } }
    expect(fake.update).toHaveBeenCalledWith('repo', '2', { statusId: 'todo', ...system })
    expect(fake.addComment).toHaveBeenCalledWith('repo', '2', STALE_COMMENT, system)
    const receipts = await takeUnshownReceipts()
    expect(receipts.map((receipt) => receipt.kind)).toEqual(['plans-closed', 'task-reset'])
    expect(await takeUnshownReceipts()).toEqual([])
  })

  it('leaves a task alone while one of its chats is open', async () => {
    await runTidy(repos, (id) => id === 'ended-chat', NOW)
    expect(fake.update).not.toHaveBeenCalled()
  })

  it('undo reopens a plan, and the plan is not closed again by itself', async () => {
    await runTidy(repos, () => true, NOW)
    const [closed] = await takeUnshownReceipts()
    await undoTidy(repos, closed.id)
    expect(fake.saveGoal).toHaveBeenLastCalledWith(repos, { id: 'g-1', done: false })
    fake.saveGoal.mockClear()
    await runTidy(repos, () => true, NOW)
    expect(fake.saveGoal).not.toHaveBeenCalled()
  })

  it('undo puts a sent-back task back to its old status', async () => {
    await runTidy(repos, () => false, NOW)
    const reset = (await takeUnshownReceipts()).find((receipt) => receipt.kind === 'task-reset')
    await undoTidy(repos, reset?.id ?? '')
    expect(fake.update).toHaveBeenLastCalledWith('repo', '2', { statusId: 'doing' })
  })
})
