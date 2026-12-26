// Forca fork (FOR-546, fleet/plans/tasks-redesign.md "Plan page"): a plan's page from loaded data:
// header, the approval box for a draft, the phase stepper and the right column (below when narrow).
import { useState } from 'react'
import type React from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import {
  isDraftGoal,
  type FleetGoal,
  type GoalHorizon
} from '../../../../../../../shared/fleet/trackers/goal-types'
import {
  orderedPhases,
  roadmapPlan
} from '../../../../../../../shared/fleet/trackers/roadmap-types'
import type { FleetTaskSummary } from '../../../../../../../shared/fleet/trackers/tracker-types'
import type { FleetTrackersClient } from '../../../fleet-trackers-client'
import { GoalApprovalBox } from '../../../sidebar/GoalApprovalBox'
import { GoalEditor } from '../../../scope/GoalEditor'
import { phaseState } from '../../ui/task-glyphs'
import { PlanHeader } from './PlanHeader'
import { PhaseStepper } from './PhaseStepper'
import { PlanRail } from './PlanRail'
import { phaseRows, type PlanFacts } from './plan-model'
import type { PlanFiles } from './use-plan-files'

export type PlanPageActions = {
  onRoadmap: () => void
  onOpenFeature: (featureId: string) => void
  onOpenTask: (task: FleetTaskSummary) => void
  onStart: (task: FleetTaskSummary) => void
  onOpenChat: (sessionId: string) => void
  onMove: (horizon: GoalHorizon | null) => void
  onDeleted: () => void
}

export function PlanPageView({
  client,
  goal,
  feature,
  tasks,
  facts,
  files,
  narrow,
  now,
  actions
}: {
  client: FleetTrackersClient
  goal: FleetGoal
  feature: FleetGoal | null
  /** The plan's own tasks. */
  tasks: readonly FleetTaskSummary[]
  facts: PlanFacts
  files: Pick<PlanFiles, 'plan' | 'mockups' | 'open'>
  narrow: boolean
  now?: Date
  actions: PlanPageActions
}): React.JSX.Element {
  const t = useTranslate()
  const [editing, setEditing] = useState(false)
  const phases = orderedPhases(tasks)
  const placed = roadmapPlan(goal, tasks)
  const rows = phaseRows(goal, phases, tasks, facts)
  const commits = phases.reduce(
    (sum, phase) => sum + (facts.commits.get(phase.ref.id)?.commits.length ?? 0),
    0
  )
  const chats = new Set(tasks.flatMap((task) => task.planning?.chats ?? [])).size
  const planChatTitle = goal.planChat ? (facts.chats.get(goal.planChat)?.title ?? null) : null

  return (
    <div className="flex min-w-0 flex-col gap-3 px-3.5 py-3" data-forca-plan-page={goal.id}>
      <PlanHeader
        goal={goal}
        feature={feature}
        column={placed.column}
        pinned={placed.pinned}
        phases={phases.map((phase) => phaseState(phase.status))}
        commits={commits}
        chats={chats}
        files={files}
        planChatTitle={planChatTitle}
        onRoadmap={actions.onRoadmap}
        onOpenFeature={actions.onOpenFeature}
        onOpenChat={actions.onOpenChat}
        onEdit={() => setEditing(true)}
        onMove={actions.onMove}
      />
      {isDraftGoal(goal) && !goal.done ? <GoalApprovalBox client={client} goal={goal} /> : null}
      {editing ? (
        <div className="flex flex-col gap-2 rounded-md border border-border p-3">
          <GoalEditor client={client} goal={goal} tasks={tasks} onDeleted={actions.onDeleted} />
          <Button size="xs" variant="ghost" className="self-end" onClick={() => setEditing(false)}>
            {t('fleet.tasksTab.plan.closeEditor', 'Close')}
          </Button>
        </div>
      ) : null}
      <div
        className={cn('grid gap-4', narrow ? 'grid-cols-1' : 'grid-cols-[minmax(0,1fr)_15.5rem]')}
      >
        <PhaseStepper
          rows={rows}
          facts={facts}
          now={now}
          onOpenTask={actions.onOpenTask}
          onStart={actions.onStart}
          onOpenChat={actions.onOpenChat}
        />
        <PlanRail
          client={client}
          goal={goal}
          tasks={tasks}
          now={now}
          onOpenTask={actions.onOpenTask}
        />
      </div>
    </div>
  )
}
