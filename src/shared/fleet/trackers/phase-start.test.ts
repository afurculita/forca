import { describe, expect, it } from 'vitest'
import type { FleetGoal } from './goal-types'
import type { FleetTask } from './tracker-types'
import { handoffNote, markedHandoff, planPathIn, phaseStartPrompt } from './phase-start'

const task: FleetTask = {
  ref: { adapter: 'local', sourceId: 'p1', id: '221' },
  key: 'LOCAL-221',
  title: 'Work in Forca phase B: Start a phase',
  descriptionMarkdown: 'Start on a phase task opens a new chat.',
  status: { id: 'todo', label: 'To do', category: 'todo' },
  assignee: null,
  labels: ['phase'],
  priority: null,
  due: null,
  url: null,
  createdAt: '2026-12-14T00:00:00Z',
  updatedAt: '2026-12-14T00:00:00Z'
}

const goal: FleetGoal = {
  id: 'g-1',
  name: 'Work in Forca',
  description: 'Plan: fleet/plans/work-in-forca.md. How planning and building work.',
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
  createdAt: '',
  updatedAt: ''
}

describe('planPathIn', () => {
  it('finds a named plan, then any file in a plans folder', () => {
    expect(planPathIn(goal.description)).toBe('fleet/plans/work-in-forca.md')
    expect(planPathIn('See `docs/plans/sync.md` for more')).toBe('docs/plans/sync.md')
    expect(planPathIn('Plan: PLAN.md')).toBe('PLAN.md')
    expect(planPathIn('Read README.md')).toBeNull()
  })
})

describe('phaseStartPrompt', () => {
  it('names the task, the goal, the plan, the notes before it and the rules', () => {
    const prompt = phaseStartPrompt({
      task,
      goal,
      handoffs: [{ key: 'LOCAL-220', title: 'phase A', note: 'Done in f279bfc40.' }]
    })
    expect(prompt).toContain('Start LOCAL-221: Work in Forca phase B: Start a phase.')
    expect(prompt).toContain('Read the plan first: fleet/plans/work-in-forca.md.')
    expect(prompt).toContain('Start on a phase task opens a new chat.')
    expect(prompt).toContain('Handoff from LOCAL-220 phase A:\nDone in f279bfc40.')
    expect(prompt).toContain('`Task: LOCAL-221`')
    expect(prompt).toContain('`orca fleet-tasks finish LOCAL-221 --handoff "<note>"`')
  })

  it('prefers a plan named in the task, and cuts long notes', () => {
    const prompt = phaseStartPrompt({
      task: { ...task, descriptionMarkdown: 'Plan: fleet/plans/other.md' },
      goal,
      handoffs: [{ key: null, title: null, note: 'x'.repeat(2000) }]
    })
    expect(prompt).toContain('Read the plan first: fleet/plans/other.md.')
    expect(prompt).toContain(`Handoff from the phase before:\n${'x'.repeat(1500)} …`)
  })
})

describe('handoffNote', () => {
  const body = (bodyMarkdown: string) => ({ bodyMarkdown })

  it('takes the last Handoff: comment, even when a later comment follows', () => {
    const comments = [body('Handoff: old'), body('handoff:  Shipped X.'), body('Thanks')]
    expect(handoffNote(comments)).toBe('Shipped X.')
    expect(markedHandoff(comments)).toBe('Shipped X.')
  })

  it('falls back to the last comment for phases finished before handoff notes', () => {
    expect(handoffNote([body('First'), body('Done in abc.')])).toBe('Done in abc.')
    expect(markedHandoff([body('Done in abc.')])).toBeNull()
    expect(handoffNote([])).toBeNull()
  })
})
