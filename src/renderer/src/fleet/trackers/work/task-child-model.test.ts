import { describe, expect, it } from 'vitest'
import { makeWorktree } from '@/store/slices/worktrees/worktree.test-fixture'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import type {
  FleetTaskSummary,
  TaskStatus
} from '../../../../../shared/fleet/trackers/tracker-types'
import { childTaskOutcome, liveTaskChild, nextPhaseAfter, taskLinkItem } from './task-child-model'

const todo: TaskStatus = { id: 'todo', label: 'To do', category: 'todo' }
const doing: TaskStatus = { id: 'doing', label: 'In progress', category: 'doing' }
const done: TaskStatus = { id: 'done', label: 'Done', category: 'done' }

function task(id: string, status: TaskStatus, blocked = false): FleetTaskSummary {
  return {
    ref: { adapter: 'local', sourceId: 'p1', id },
    key: `FOR-${id}`,
    title: `Phase ${id}`,
    status,
    assignee: null,
    labels: ['phase'],
    priority: null,
    due: null,
    url: null,
    createdAt: `2026-12-0${id}T00:00:00Z`,
    updatedAt: `2026-12-0${id}T00:00:00Z`,
    planning: {
      goalId: 'plan',
      blockedReason: null,
      waitsOn: [],
      cameFrom: null,
      chats: [],
      blocked
    }
  }
}

function goal(approval: FleetGoal['approval'] = 'approved'): FleetGoal {
  return {
    id: 'plan',
    name: 'Plan',
    description: '',
    color: null,
    targetDate: null,
    done: false,
    approval,
    planChat: null,
    sentBack: null,
    kind: 'plan',
    projectId: null,
    featureId: null,
    log: [],
    createdAt: '',
    updatedAt: ''
  }
}

const uri = (id: string): string => `forca-task:///local/p1/${id}`

describe('a task child', () => {
  it('links the child to the task by its forca-task link', () => {
    expect(taskLinkItem(task('2', todo))).toMatchObject({
      provider: 'fleet',
      identifier: 'FOR-2',
      url: uri('2')
    })
  })

  it('finds the live child of a task, never a removed, archived or parentless one', () => {
    const linked = { linkedItems: [taskLinkItem(task('2', doing))] }
    const child = makeWorktree({ id: 'child', repoId: 'r', ...linked })
    const archived = makeWorktree({ id: 'old', repoId: 'r', isArchived: true, ...linked })
    const top = makeWorktree({ id: 'top', repoId: 'r', ...linked })
    const other = makeWorktree({ id: 'other', repoId: 'r' })
    const hasParent = (id: string) => id !== 'top'
    expect(liveTaskChild([archived, top, other, child], hasParent, task('2', doing))?.id).toBe(
      'child'
    )
    expect(liveTaskChild([archived, top, other], hasParent, task('2', doing))).toBeNull()
  })

  it('is done when merged into the default-branch checkout or a folder is marked Done', () => {
    expect(childTaskOutcome({ kind: 'merged', parentIsMain: true, parentIsChild: false })).toBe(
      'done'
    )
    expect(childTaskOutcome({ kind: 'merged', parentIsMain: false, parentIsChild: true })).toBe(
      'carry'
    )
    expect(childTaskOutcome({ kind: 'merged', parentIsMain: false, parentIsChild: false })).toBe(
      'carry'
    )
    expect(
      childTaskOutcome({ kind: 'folder-done', parentIsMain: false, parentIsChild: true })
    ).toBe('done')
  })

  it('offers the first open phase not waiting on anything, oldest first', () => {
    const tasks = [task('1', done), task('2', done), task('3', todo), task('4', todo)]
    expect(nextPhaseAfter(goal(), tasks, uri('2'))?.key).toBe('FOR-3')
    expect(nextPhaseAfter(goal(), [task('2', done), task('3', todo, true)], uri('2'))).toBeNull()
  })

  it('offers nothing while another phase runs, for a draft plan, or with no plan', () => {
    const tasks = [task('2', done), task('3', doing), task('4', todo)]
    expect(nextPhaseAfter(goal(), tasks, uri('2'))).toBeNull()
    expect(nextPhaseAfter(goal('draft'), [task('2', done), task('4', todo)], uri('2'))).toBeNull()
    expect(nextPhaseAfter(null, [task('4', todo)], uri('2'))).toBeNull()
  })
})
