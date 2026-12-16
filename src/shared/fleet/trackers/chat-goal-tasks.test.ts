import { describe, expect, it } from 'vitest'
import type { FleetTaskSummary, TaskStatus } from './tracker-types'
import { chatCurrentTask, chatGoalGroups } from './chat-goal-tasks'

const todo: TaskStatus = { id: 'todo', label: 'To do', category: 'todo' }
const doing: TaskStatus = { id: 'doing', label: 'In progress', category: 'doing' }
const done: TaskStatus = { id: 'done', label: 'Done', category: 'done' }

function task(
  id: string,
  status: TaskStatus,
  extra: { labels?: string[]; chats?: string[]; updated?: string } = {}
): FleetTaskSummary {
  return {
    ref: { adapter: 'local', sourceId: 'p1', id },
    key: `LOCAL-${id}`,
    title: `Task ${id}`,
    status,
    assignee: null,
    labels: extra.labels ?? [],
    priority: null,
    due: null,
    url: null,
    createdAt: `2026-12-0${id}T00:00:00Z`,
    updatedAt: extra.updated ?? `2026-12-0${id}T00:00:00Z`,
    planning: {
      goalId: 'g',
      blockedReason: null,
      waitsOn: [],
      cameFrom: null,
      chats: extra.chats ?? [],
      blocked: false
    }
  }
}

describe('chatCurrentTask', () => {
  it('picks the latest changed task in progress that the chat is linked to', () => {
    const tasks = [
      task('1', doing, { chats: ['c'], updated: '2026-12-09' }),
      task('2', doing, { chats: ['c'], updated: '2026-12-10' }),
      task('3', doing, { chats: ['other'], updated: '2026-12-11' }),
      task('4', todo, { chats: ['c'], updated: '2026-12-12' }),
      task('5', doing, { labels: ['decision'], chats: ['c'], updated: '2026-12-13' })
    ]
    expect(chatCurrentTask(tasks, 'c')?.key).toBe('LOCAL-2')
    expect(chatCurrentTask(tasks, 'nobody')).toBeNull()
  })
})

describe('chatGoalGroups', () => {
  it('lists every phase, then what needs the user, then other open work', () => {
    const groups = chatGoalGroups([
      task('4', todo, { labels: ['phase'] }),
      task('1', done, { labels: ['phase'] }),
      task('5', todo, { labels: ['verify'] }),
      task('6', todo, { labels: ['decision'] }),
      task('7', todo, { labels: ['follow-up'] }),
      task('8', done, { labels: ['follow-up'] })
    ])
    expect(groups.phases.map((t) => t.key)).toEqual(['LOCAL-1', 'LOCAL-4'])
    expect(groups.needsYou.map((t) => t.key)).toEqual(['LOCAL-6', 'LOCAL-5'])
    expect(groups.other.map((t) => t.key)).toEqual(['LOCAL-7'])
    expect(groups.doneOther).toBe(1)
  })
})
