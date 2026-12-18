// Forca fork: on a goal page, the feature a plan builds, or the plans that build a feature
// (fleet/plans/task-keys-features.md, phase 2).
import { Button } from '@/components/ui/button'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import type { FleetScopeRef } from '../../../../../shared/fleet/trackers/overview-types'
import { useTranslate } from '@/i18n/use-translate'

export function GoalFeatureLine({
  goal,
  goals,
  onOpenScope
}: {
  goal: FleetGoal
  goals: readonly FleetGoal[]
  onOpenScope: (scope: FleetScopeRef) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const open = (target: FleetGoal) => (
    <Button
      key={target.id}
      variant="link"
      size="xs"
      onClick={() => onOpenScope({ kind: 'goal', id: target.id })}
    >
      {target.name}
    </Button>
  )
  if (goal.kind === 'plan') {
    const feature = goals.find((other) => other.id === goal.featureId)
    return feature ? (
      <p className="flex items-center gap-1 text-xs text-muted-foreground">
        {t('fleet.goalPlace.builds', 'Builds the feature')}
        {open(feature)}
      </p>
    ) : null
  }
  const plans = goals.filter((other) => other.featureId === goal.id)
  return (
    <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
      {plans.length
        ? t('fleet.goalPlace.plans', 'Plans in this feature:')
        : t(
            'fleet.goalPlace.noPlans',
            'A feature. Its own tasks and the tasks of its plans count here.'
          )}
      {plans.map(open)}
    </p>
  )
}
