// Forca fork: whether a goal is a plan or a feature, and the feature a plan builds
// (fleet/plans/task-keys-features.md, phase 2).
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  goalsOfProject,
  type FleetGoal,
  type FleetGoalInput
} from '../../../../../shared/fleet/trackers/goal-types'
import { NONE } from '../task-page/FleetTaskFieldEditors'
import { useTranslate } from '@/i18n/use-translate'

export function GoalPlaceEditor({
  goal,
  goals,
  busy,
  onSave
}: {
  goal: FleetGoal
  /** Every goal, to offer the features of the goal's project. */
  goals: readonly FleetGoal[]
  busy: boolean
  onSave: (patch: Omit<FleetGoalInput, 'id'>) => void
}): React.JSX.Element {
  const t = useTranslate()
  const features = goalsOfProject(goals, goal.projectId).filter(
    (other) =>
      other.kind === 'feature' &&
      other.id !== goal.id &&
      (!other.done || other.id === goal.featureId)
  )
  const hasPlans = goals.some((other) => other.featureId === goal.id)
  return (
    <>
      <Select
        value={goal.kind}
        disabled={busy}
        onValueChange={(value) => onSave({ kind: value === 'feature' ? 'feature' : 'plan' })}
      >
        <SelectTrigger size="sm" className="w-32" aria-label={t('fleet.goalPlace.kind', 'Kind')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="plan" disabled={hasPlans}>
            {t('fleet.goalPlace.plan', 'Plan')}
          </SelectItem>
          <SelectItem value="feature">{t('fleet.goalPlace.feature', 'Feature')}</SelectItem>
        </SelectContent>
      </Select>
      {goal.kind === 'plan' ? (
        <Select
          value={goal.featureId ?? NONE}
          disabled={busy}
          onValueChange={(value) => onSave({ featureId: value === NONE ? null : value })}
        >
          <SelectTrigger
            size="sm"
            className="w-48"
            aria-label={t('fleet.goalPlace.featureOf', 'Feature it builds')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>{t('fleet.goalPlace.noFeature', 'No feature')}</SelectItem>
            {features.map((feature) => (
              <SelectItem key={feature.id} value={feature.id}>
                {feature.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
    </>
  )
}
