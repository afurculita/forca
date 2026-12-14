import { describe, expect, it } from 'vitest'
import { badgeText, outsideDock, projectTasks, spaceActivity } from './space-activity'
import type { ChatState } from './spaces-model'

const chats = (...states: ChatState[]) => states.map((state) => ({ state }))

describe('project activity counts', () => {
  it('counts working agents, chats waiting for you and tasks in progress', () => {
    const activity = spaceActivity(
      new Map([
        ['billing', chats('working', 'working', 'waiting', 'blocked', 'done', 'idle')],
        ['quiet', chats('done')]
      ]),
      new Map([
        ['billing', ['t1', 't2', 't3']],
        ['tasks-only', ['t4']]
      ])
    )
    expect(activity.get('billing')).toEqual({ working: 2, waiting: 2, tasks: 3 })
    expect(activity.get('quiet')).toEqual({ working: 0, waiting: 0, tasks: 0 })
    expect(activity.get('tasks-only')).toEqual({ working: 0, waiting: 0, tasks: 1 })
  })

  it('takes a project its own Local tasks in progress and tasks linked to its workspaces, once each', () => {
    const tasks = [
      { id: 'a', keys: ['forca-task://local/p1/a'], adapter: 'local', sourceId: 'p1', doing: true },
      {
        id: 'b',
        keys: ['forca-task://local/p1/b'],
        adapter: 'local',
        sourceId: 'p1',
        doing: false
      },
      { id: 'c', keys: ['forca-task://local/p2/c'], adapter: 'local', sourceId: 'p2', doing: true },
      {
        id: 'd',
        keys: ['https://app.asana.com/0/1/2', 'forca-task://asana/ws/d'],
        adapter: 'asana',
        sourceId: 'ws',
        doing: true
      },
      // Linked and its own: still one.
      { id: 'e', keys: ['forca-task://local/p1/e'], adapter: 'local', sourceId: 'p1', doing: true }
    ]
    const linked = new Set(['https://app.asana.com/0/1/2', 'forca-task://local/p1/e'])
    expect(projectTasks(tasks, 'p1', linked).map((task) => task.id)).toEqual(['a', 'd', 'e'])
    expect(projectTasks(tasks, 'p2', new Set()).map((task) => task.id)).toEqual(['c'])
  })

  it('sums agents working and chats waiting over the projects the dock does not show', () => {
    const activity = new Map([
      ['in-dock', { working: 5, waiting: 5, tasks: 1 }],
      ['scrolled-away', { working: 2, waiting: 0, tasks: 0 }],
      ['not-pinned', { working: 1, waiting: 1, tasks: 4 }],
      ['quiet', { working: 0, waiting: 0, tasks: 0 }]
    ])
    expect(outsideDock(activity, ['in-dock'])).toEqual({ working: 3, waiting: 1 })
    expect(outsideDock(activity, [...activity.keys()])).toEqual({ working: 0, waiting: 0 })
  })

  it('hides zero and caps at 9+', () => {
    expect(badgeText(0)).toBeNull()
    expect(badgeText(3)).toBe('3')
    expect(badgeText(9)).toBe('9')
    expect(badgeText(10)).toBe('9+')
  })
})
