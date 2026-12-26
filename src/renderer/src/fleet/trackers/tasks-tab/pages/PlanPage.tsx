// Forca fork (FOR-543, FOR-546): a plan's page inside the Tasks tab: its phases as a stepper with
// handoffs, the live chat and Start, and the decisions, checks, follow-ups and log beside them. A
// feature still opens the goal page it had (fleet/plans/tasks-redesign.md, "Plan page").
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslate } from '@/i18n/use-translate'
import { translate } from '@/i18n/i18n'
import { isFeature, type FleetGoal } from '../../../../../../shared/fleet/trackers/goal-types'
import { orderedPhases } from '../../../../../../shared/fleet/trackers/roadmap-types'
import {
  fleetTaskUri,
  type FleetTaskSummary
} from '../../../../../../shared/fleet/trackers/tracker-types'
import { openChatUrl } from '../../../forca-url/forca-url-places'
import { errorText } from '../../fleet-trackers-client'
import { FleetScopePage } from '../../scope/FleetScopePage'
import { forgetFleetGoals, useFleetGoals } from '../../task-page/use-fleet-goals'
import { useTasksTab } from '../tasks-tab-context'
import type { TasksTabViewProps } from '../tasks-tab-nav'
import { useTasksTabWidth } from '../use-tasks-tab-width'
import { setGoalHorizon } from '../views/roadmap/use-roadmap'
import { PlanPageView } from './plan/PlanPageView'
import { usePlanFacts } from './plan/use-plan-facts'
import { usePlanFiles } from './plan/use-plan-files'

export function PlanPage({
  projectId,
  nav,
  goalId
}: TasksTabViewProps & { goalId: string }): React.JSX.Element {
  const t = useTranslate()
  const { client, scope, startTask } = useTasksTab()
  // The goals list reloads after an edit here (GoalEditor), before the project's tasks do.
  const goals = useFleetGoals(client)
  const goal =
    goals.find((entry) => entry.id === goalId) ?? scope?.goals.find((g) => g.id === goalId)
  if (goal && isFeature(goal)) {
    return (
      <div className="flex min-h-0 flex-1 flex-col px-3.5 py-3">
        <FleetScopePage
          key={goalId}
          client={client}
          scope={{ kind: 'goal', id: goalId }}
          onBack={nav.back}
          onOpen={(ref) => nav.openTask(fleetTaskUri(ref))}
          onOpenScope={(next) =>
            next.kind === 'goal' ? nav.openPlan(next.id) : nav.setView('roadmap')
          }
          onStart={startTask}
        />
      </div>
    )
  }
  if (!goal || !scope) {
    return scope ? (
      <p className="p-4 text-sm text-muted-foreground">
        {t('fleet.tasksTab.plan.gone', 'This plan is not in this project anymore.')}
      </p>
    ) : (
      <Loader2 className="m-4 size-4 animate-spin text-muted-foreground" />
    )
  }
  const feature = goals.find((entry) => entry.id === goal.featureId) ?? null
  return (
    <LoadedPlanPage
      projectId={projectId}
      nav={nav}
      goal={goal}
      feature={feature}
      tasks={scope.tasks.filter((task) => task.planning?.goalId === goal.id)}
    />
  )
}

function LoadedPlanPage({
  nav,
  goal,
  feature,
  tasks
}: TasksTabViewProps & {
  goal: FleetGoal
  feature: FleetGoal | null
  tasks: FleetTaskSummary[]
}): React.JSX.Element {
  const { client, worktreeId, startTask } = useTasksTab()
  const { narrow } = useTasksTabWidth()
  const facts = usePlanFacts(client, goal, tasks, orderedPhases(tasks))
  const files = usePlanFiles(worktreeId, goal.description)
  const openTask = (task: FleetTaskSummary): void =>
    nav.openTask(task.key || fleetTaskUri(task.ref))
  return (
    <PlanPageView
      client={client}
      goal={goal}
      feature={feature}
      tasks={tasks}
      facts={facts}
      files={files}
      narrow={narrow}
      actions={{
        onRoadmap: () => nav.setView('roadmap'),
        onOpenFeature: nav.openPlan,
        onOpenTask: openTask,
        onStart: startTask,
        onOpenChat: (sessionId) => void openChatUrl(sessionId, null),
        onMove: (horizon) =>
          void setGoalHorizon(client, goal.id, horizon, horizon === null ? null : undefined).then(
            () => forgetFleetGoals(),
            (caught) =>
              toast.error(
                translate(
                  'fleet.tasksTab.roadmap.moveFailed',
                  'Could not move the plan: {{error}}',
                  { error: errorText(caught) }
                )
              )
          ),
        onDeleted: nav.back
      }}
    />
  )
}
