// Forca fork: the goals a chat worked on, one line each, in its recap strip and hover card
// (fleet/plans/work-tracking.md, phase C). A line opens the goal's page on the Tasks page.
import type React from 'react'
import { ChevronRight, Target } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import type { ChatGoalWork } from '../../../../shared/fleet/trackers/overview-types'
import { goalDot } from '../trackers/task-page/use-fleet-goals'
import { requestFleetScopeOpen } from '../trackers/task-page/fleet-task-open-request'

function openGoal(goalId: string): void {
  requestFleetScopeOpen({ kind: 'goal', id: goalId })
  useAppStore.getState().openTaskPage({ taskSource: 'fleet' }, { recordTasksInteraction: false })
}

/** `inset` pads each line like the strip's own row; the hover card has its own padding. */
export function ChatWorkLines({
  goals,
  inset
}: {
  goals: readonly ChatGoalWork[]
  inset: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  if (!goals.length) {
    return null
  }
  return (
    <ul aria-label={t('fleet.sessionRecap.work', 'Work')}>
      {goals.map(({ goal, line }) => (
        <li key={goal.id}>
          <button
            type="button"
            title={t('fleet.sessionRecap.openGoal', 'Open the goal page')}
            onClick={() => openGoal(goal.id)}
            className={cn(
              'flex w-full min-w-0 items-center gap-2 rounded-sm text-left text-[12px] hover:bg-accent/50',
              inset ? 'px-3.5 py-1' : 'px-1 py-0.5'
            )}
          >
            <Target className="size-3.5 shrink-0 text-muted-foreground" />
            <span className={cn('size-2 shrink-0 rounded-full', goalDot(goal))} />
            <span className="max-w-[45%] shrink-0 truncate font-medium">{goal.name}</span>
            {/* The narrow hover card wraps the line; the wide strip keeps it to one row. */}
            <span className={cn('min-w-0 flex-1 text-muted-foreground', inset && 'truncate')}>
              {line}
            </span>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  )
}
