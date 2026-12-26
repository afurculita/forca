import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatch } from '../dispatch/dispatch'
import { RuntimeClient } from '../runtime/client'
import { decisionBody, titled } from './fleet-tasks-verbs'
import { nextReadyTask } from './fleet-tasks-list'
import type { FleetTaskSummary } from '../../shared/fleet/trackers/tracker-types'

const reply = (result: unknown) => ({
  ok: true as const,
  id: 'mock-response',
  _meta: { runtimeId: 'mock-host' },
  result
})

const ref = (id: string) => ({ adapter: 'local' as const, sourceId: 'repo-1', id })

function task(id: string, extra: Partial<FleetTaskSummary> = {}): FleetTaskSummary {
  return {
    ref: ref(id),
    key: `FOR-${id}`,
    title: `Task ${id}`,
    status: { id: 'todo', label: 'To do', category: 'todo' },
    assignee: null,
    labels: [],
    priority: null,
    due: null,
    url: null,
    createdAt: `2026-12-0${id}T00:00:00Z`,
    updatedAt: null,
    ...extra
  }
}

const chatTask = task('7', {
  status: { id: 'doing', label: 'In progress', category: 'doing' },
  planning: {
    goalId: 'g-1',
    blockedReason: null,
    waitsOn: [],
    cameFrom: null,
    chats: ['chat-1'],
    blocked: false
  }
})

function setup(results: Record<string, unknown>) {
  const client = new RuntimeClient('/mock/orca')
  const call = vi
    .spyOn(client, 'call')
    .mockImplementation(async (method: string) => reply(results[method]))
  vi.spyOn(console, 'log').mockImplementation(() => {})
  const note = vi.spyOn(console, 'error').mockImplementation(() => {})
  const run = (path: string[], flags: [string, string][]) =>
    dispatch(path, { client, flags: new Map(flags), cwd: '/elsewhere', json: false })
  const params = (method: string) =>
    call.mock.calls.find(([name]) => name === method)?.[1] as Record<string, unknown> | undefined
  return { call, note, run, params }
}

beforeEach(() => {
  vi.stubEnv('ORCA_AGENT_SESSION_ID', 'chat-1')
  vi.stubEnv('ORCA_TASK', '')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

const base = {
  'repo.list': { repos: [] },
  'fleetTrackers.chatWork': { goals: [], current: chatTask },
  'fleetTrackers.create': task('8'),
  'fleetTrackers.goals': [{ id: 'g-2', name: 'Launch', projectId: 'repo-1', kind: 'plan' }]
}

describe('the chat knows its task', () => {
  it('comments on the chat task when no task is named, and says which', async () => {
    const { note, run, params } = setup({ ...base, 'fleetTrackers.addComment': { id: 'c1' } })
    await run(['fleet-tasks', 'comment', 'add'], [['body', 'Halfway']])
    expect(params('fleetTrackers.addComment')).toMatchObject({ ref: ref('7') })
    expect(note).toHaveBeenCalledWith("FOR-7: this chat's task")
  })

  it('refuses a missing task outside a chat', async () => {
    vi.stubEnv('ORCA_AGENT_SESSION_ID', '')
    const { run } = setup(base)
    await expect(run(['fleet-tasks', 'comment', 'list'], [])).rejects.toThrow(/Name the task/)
  })

  it('makes a Decide task from the chat task, in its goal and project', async () => {
    vi.stubEnv('CLAUDECODE', '1')
    const { run, params } = setup(base)
    await run(
      ['fleet-tasks', 'ask'],
      [
        ['question', 'Rename it?'],
        ['option', 'Yes'],
        ['recommend', '1']
      ]
    )
    expect(params('fleetTrackers.create')).toEqual({
      adapter: 'local',
      task: {
        cameFrom: ref('7'),
        goalId: 'g-1',
        chatId: 'chat-1',
        actor: { type: 'agent', agent: 'claude', sessionId: 'chat-1' },
        sourceId: 'repo-1',
        title: 'Decide: Rename it?',
        labels: ['decision'],
        descriptionMarkdown: '(1) Yes\n\nRecommendation: (1)',
        decision: { options: ['Yes'], recommended: 0 }
      }
    })
  })

  it('lets --goal and --from name something else', async () => {
    const { run, params } = setup(base)
    await run(
      ['fleet-tasks', 'follow'],
      [
        ['title', 'Flicker'],
        ['goal', 'Launch'],
        ['from', 'none']
      ]
    )
    expect(params('fleetTrackers.create')?.task).toMatchObject({
      goalId: 'g-2',
      cameFrom: null,
      labels: ['follow-up']
    })
  })

  it('lists with a goal and label, in the chat task project, on Local', async () => {
    const { run, params } = setup({
      ...base,
      'fleetTrackers.search': { tasks: [], nextCursor: null }
    })
    await run(
      ['fleet-tasks', 'list'],
      [
        ['goal', 'none'],
        ['label', 'verify']
      ]
    )
    expect(params('fleetTrackers.search')).toEqual({
      adapter: 'local',
      query: {
        sourceId: 'repo-1',
        categories: ['todo', 'doing'],
        goalId: null,
        label: 'verify',
        limit: 50
      }
    })
  })
})

describe('verb helpers', () => {
  it('adds the prefix once', () => {
    expect(titled('Verify', 'Login works')).toBe('Verify: Login works')
    expect(titled('Verify', 'verify: Login works')).toBe('verify: Login works')
  })

  it('refuses a recommendation that names no option', () => {
    expect(() => decisionBody(['A', 'B'], 3)).toThrow(/from 1 to 2/)
    expect(decisionBody(['A', 'B'], undefined, 'Why')).toBe('Why\n\n(1) A\n(2) B')
  })

  it('picks the oldest open task that waits on nothing and is not for the person', () => {
    const blocked = task('1', {
      planning: { ...chatTask.planning!, blocked: true }
    })
    const question = task('2', { labels: ['decision'] })
    const doing = task('3', { status: chatTask.status })
    expect(nextReadyTask([task('5'), blocked, question, doing, task('4')])?.key).toBe('FOR-4')
  })
})
