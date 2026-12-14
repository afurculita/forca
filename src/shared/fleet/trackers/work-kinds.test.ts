import { describe, expect, it } from 'vitest'
import type { FleetTaskSummary, TaskStatus } from './tracker-types'
import { overviewSections } from './overview-sections'
import { workKind, workLeft, workLeftText, workProgressText, workTree } from './work-kinds'

const todo: TaskStatus = { id: 'todo', label: 'To do', category: 'todo' }
const done: TaskStatus = { id: 'done', label: 'Done', category: 'done' }
const ref = (id: string) => ({ adapter: 'local' as const, sourceId: 'p1', id })

function task(
  id: string,
  labels: string[],
  from: string | null = null,
  s = todo
): FleetTaskSummary {
  return {
    ref: ref(id),
    key: `LOCAL-${id}`,
    title: id,
    status: s,
    assignee: null,
    labels,
    priority: null,
    due: null,
    url: null,
    createdAt: `2026-12-0${id}T00:00:00Z`,
    updatedAt: null,
    planning: {
      goalId: 'g',
      blockedReason: null,
      waitsOn: [],
      cameFrom: from ? { ref: ref(from), key: null, title: null, done: null } : null,
      chats: [],
      blocked: false
    }
  }
}

const ids = (nodes: ReturnType<typeof workTree>): unknown[] =>
  nodes.map((node) => [node.task.ref.id, ...(node.children.length ? [ids(node.children)] : [])])

describe('work kinds', () => {
  it('reads the kind from labels, a decision first', () => {
    expect(workKind(task('1', ['Phase']))).toBe('phase')
    expect(workKind(task('1', ['verify', 'decision']))).toBe('decision')
    expect(workKind(task('1', ['docs']))).toBeNull()
  })

  it('counts what is left and says it in words', () => {
    const tasks = [
      task('1', ['phase'], null, done),
      task('2', ['phase']),
      task('3', ['follow-up'], '1'),
      task('4', ['follow-up'], '1'),
      task('5', ['decision'], '2'),
      task('6', ['verify'], '1', done)
    ]
    expect(workLeft(tasks)).toEqual({ phase: 1, 'follow-up': 2, decision: 1, verify: 0, other: 0 })
    expect(workLeftText(workLeft(tasks))).toBe('1 phase · 2 follow-ups · 1 decision')
    expect(workLeftText(workLeft([]))).toBe('Nothing left')
  })

  it("says a plan's progress in one line, by phases when it has them", () => {
    const tasks = [
      task('1', ['phase'], null, done),
      task('2', ['phase']),
      task('3', ['follow-up'], '1'),
      task('4', ['decision'], '2'),
      task('5', [])
    ]
    expect(workProgressText(tasks)).toBe('1 of 2 phases · 1 follow-up · 1 task · 1 decision')
    expect(workProgressText([task('1', ['phase'], null, done)])).toBe('1 of 1 phase')
    expect(
      workProgressText([task('1', [], null, done), task('2', []), task('3', ['verify'])])
    ).toBe('1 of 3 done · 1 to verify')
  })

  it('nests tasks under where they came from, keeping loops and outside origins', () => {
    const tasks = [
      task('3', ['follow-up'], '1'),
      task('1', ['phase']),
      task('2', ['phase']),
      task('4', [], '3'),
      task('5', [], '9'),
      task('6', [], '7'),
      task('7', [], '6')
    ]
    expect(ids(workTree(tasks))).toEqual([['1', [['3', [['4']]]]], ['2'], ['5'], ['6', [['7']]]])
  })

  it('puts open decisions under Needs you', () => {
    const sections = overviewSections(
      [task('1', ['decision']), task('2', ['decision'], null, done)],
      { goalId: null, projectId: null },
      () => false
    )
    expect(sections.needsYou.map((t) => t.ref.id)).toEqual(['1'])
    expect(sections.doneRecently.map((t) => t.ref.id)).toEqual(['2'])
  })
})
