// Forca fork: kind, Blocked and goal badges on task rows and board cards (fleet/plans/task-projects.md).
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/class-names'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import { goalDot } from './use-fleet-goals'
import { KindBadge } from './KindBadge'
import { workKind } from '../../../../../shared/fleet/trackers/work-kinds'

function blockedTitle(task: FleetTaskSummary): string {
  const planning = task.planning
  const waiting = planning?.waitsOn.filter((wait) => wait.done !== true) ?? []
  return [
    planning?.blockedReason,
    waiting.length ? `Waits on ${waiting.map((wait) => wait.key ?? wait.ref.id).join(', ')}` : null
  ]
    .filter(Boolean)
    .join('. ')
}

export function FleetTaskBadges({
  task,
  goals
}: {
  task: FleetTaskSummary
  goals: FleetGoal[]
}): React.JSX.Element | null {
  const planning = task.planning
  if (!planning) {
    return null
  }
  const goal = planning.goalId ? goals.find((g) => g.id === planning.goalId) : undefined
  if (!planning.blocked && !planning.goalId && !workKind(task)) {
    return null
  }
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      <KindBadge task={task} />
      {planning.blocked && task.status?.category !== 'done' ? (
        <Badge variant="destructive" title={blockedTitle(task)}>
          Blocked
        </Badge>
      ) : null}
      {planning.goalId ? (
        <span className="flex max-w-36 items-center gap-1 text-xs text-muted-foreground">
          <span className={cn('size-2 shrink-0 rounded-full', goalDot(goal))} />
          <span className="truncate">{goal?.name ?? 'Unknown goal'}</span>
        </span>
      ) : null}
    </span>
  )
}
