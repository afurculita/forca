import { describe, expect, it } from 'vitest'
import { featureGoalIds, goalsOfProject, groupByFeature } from './goal-types'

type G = {
  id: string
  kind: 'plan' | 'feature'
  featureId: string | null
  projectId: string | null
}
const g = (id: string, kind: G['kind'], featureId: string | null, projectId: string | null): G => ({
  id,
  kind,
  featureId,
  projectId
})

describe('goal helpers', () => {
  const goals = [
    g('f1', 'feature', null, 'avo'),
    g('p1', 'plan', 'f1', 'avo'),
    g('p2', 'plan', null, 'avo'),
    g('p3', 'plan', null, 'for'),
    g('all', 'plan', null, null),
    g('f2', 'feature', null, 'avo')
  ]

  it('shows a project its own goals and those for every project', () => {
    expect(goalsOfProject(goals, 'avo').map((x) => x.id)).toEqual(['f1', 'p1', 'p2', 'all', 'f2'])
    expect(goalsOfProject(goals, null)).toHaveLength(6)
  })

  it('groups plans under their feature, loose plans last', () => {
    const groups = groupByFeature(goalsOfProject(goals, 'avo'))
    expect(groups.map((x) => [x.feature?.id ?? null, x.plans.map((p) => p.id)])).toEqual([
      ['f1', ['p1']],
      ['f2', []],
      [null, ['p2', 'all']]
    ])
  })

  it('counts a feature and its plans together', () => {
    expect(featureGoalIds([], 'f1')).toEqual(['f1'])
  })
})
