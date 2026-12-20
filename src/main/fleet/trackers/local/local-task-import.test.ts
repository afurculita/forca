import { describe, expect, it } from 'vitest'
import { planLocalImport, type LocalImportInput } from './local-task-import'
import { newLocalTask } from './local-task-patch'
import type { FleetGoal } from '../../../../shared/fleet/trackers/goal-types'

const NOW = '2026-12-17T12:00:00.000Z'
const goal: FleetGoal = {
  id: 'g1',
  name: 'Avocabo',
  description: '',
  color: null,
  targetDate: null,
  done: false,
  approval: 'approved',
  planChat: null,
  sentBack: null,
  kind: 'plan',
  projectId: null,
  featureId: null,
  log: [],
  createdAt: NOW,
  updatedAt: NOW
}

function plan(items: LocalImportInput['items']) {
  return planLocalImport({
    sourceId: 'repo',
    keys: { prefix: 'AVO', old: ['AVOC'] },
    ownerOf: (prefix) => (prefix === 'FOR' ? 'forca' : null),
    existing: [newLocalTask(4, 'Old', NOW)],
    items,
    goals: [goal],
    now: NOW,
    author: 'me'
  })
}

describe('planLocalImport', () => {
  it('numbers tasks after the existing ones and keeps their dates', () => {
    const { tasks, result, errors } = plan([
      {
        key: 'AV-1',
        title: 'Hub',
        status: "Won't do",
        createdAt: '2025-01-05',
        doneAt: '2025-02-01',
        goal: 'avocabo',
        comments: [
          { body: 'second', at: '2025-01-20' },
          { body: 'first', at: '2025-01-10', author: 'Ana' }
        ]
      },
      { title: 'Child', from: 'AV-1', waitsOn: ['LOCAL-4', 'AV-1'], priority: 'High' }
    ])
    expect(errors).toEqual([])
    expect(result.map((r) => r.key)).toEqual(['AVO-5', 'AVO-6'])
    expect(tasks[0]).toMatchObject({
      status: 'wontdo',
      goal: 'g1',
      createdAt: '2025-01-05T00:00:00.000Z',
      doneAt: '2025-02-01T00:00:00.000Z',
      // The latest of its own dates, not the import time.
      updatedAt: '2025-02-01T00:00:00.000Z'
    })
    expect(tasks[0].comments.map((c) => [c.body, c.author])).toEqual([
      ['first', 'Ana'],
      ['second', 'me']
    ])
    expect(tasks[1]).toMatchObject({
      from: 'forca-task:///local/repo/5',
      waitsOn: ['forca-task:///local/repo/4', 'forca-task:///local/repo/5'],
      priority: 'high',
      createdAt: NOW,
      updatedAt: NOW
    })
  })

  it('reports every bad item and makes nothing', () => {
    const { errors } = plan([
      { title: 'A', status: 'wontfix', createdAt: 'last week' },
      { title: 'B', from: 'LOCAL-99', goal: 'Nope', due: '2025-02-30' },
      { title: 'C', status: 'Doing', doneAt: '2025-01-01' },
      { key: 'X', title: 'D' },
      { key: 'X', title: 'E' }
    ])
    expect(errors.join('\n')).toMatch(/Item 1.*unknown status "wontfix"/)
    expect(errors.join('\n')).toMatch(/Item 1.*createdAt "last week"/)
    expect(errors.join('\n')).toMatch(/Item 2.*LOCAL-99 is not a task/)
    expect(errors.join('\n')).toMatch(/Item 2.*no goal named "Nope"/)
    expect(errors.join('\n')).toMatch(/Item 2.*due "2025-02-30" is not a day/)
    expect(errors.join('\n')).toMatch(/Item 3.*closed status/)
    expect(errors.join('\n')).toMatch(/Item 5: key "X" is used by another item/)
  })

  it('lets a task wait on a later item in the same file', () => {
    const { tasks, errors } = plan([{ title: 'First', waitsOn: ['LOCAL-6'] }, { title: 'Second' }])
    expect(errors).toEqual([])
    expect(tasks[0].waitsOn).toEqual(['forca-task:///local/repo/6'])
  })

  it('reads every name of the project tasks, and keys of other projects', () => {
    const { tasks, errors } = plan([
      { title: 'A', waitsOn: ['AVO-4', 'AVOC-4', 'LOCAL-4', 'FOR-2'] },
      { title: 'B', key: 'avo-9' }
    ])
    expect(errors).toEqual([
      'Item 2: key "avo-9" looks like this project\'s task key; pick another.'
    ])
    expect(tasks[0].waitsOn).toEqual(['forca-task:///local/repo/4', 'forca-task:///local/forca/2'])
  })
})
