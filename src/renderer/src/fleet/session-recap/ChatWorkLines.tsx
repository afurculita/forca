// Forca fork: the goals a chat worked on, one line each, in its recap strip and hover card
// (fleet/plans/work-tracking.md, phase C). A line names the task the chat works on now; in the
// strip it opens the goal's tasks in place, so the user stays in the chat; in the hover card it
// opens the goal's page (fleet/plans/tasks-in-chat.md, phase 1).
import { useState } from 'react'
import type React from 'react'
import { ChevronDown, ChevronRight, Target } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { ChatGoalWork } from '../../../../shared/fleet/trackers/overview-types'
import type { FleetTaskSummary } from '../../../../shared/fleet/trackers/tracker-types'
import { workKind } from '../../../../shared/fleet/trackers/work-kinds'
import type { FleetTrackersClient } from '../trackers/fleet-trackers-client'
import { goalDot } from '../trackers/task-page/use-fleet-goals'
import { openFleetGoalPage } from '../trackers/sidebar/open-in-tasks'
import { phaseTitle } from '../trackers/sidebar/SidebarGoalRow'
import { ChatGoalTaskList } from './ChatGoalTaskList'

/** The green "working on" chip: the task's key and its short title. */
function NowChip({
  task,
  className
}: {
  task: FleetTaskSummary
  className?: string
}): React.JSX.Element {
  return (
    <span
      data-forca-chat-now={task.key}
      title={task.title}
      className={cn(
        'flex min-w-0 shrink items-center gap-1.5 rounded-full border border-status-success-border bg-status-success-background px-2 py-px',
        className
      )}
    >
      <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-status-success" />
      <span className="shrink-0 font-mono text-[10.5px]">{task.key}</span>
      <span className="min-w-0 truncate">
        {workKind(task) === 'phase' ? phaseTitle(task) : task.title}
      </span>
    </span>
  )
}

/**
 * `inset` pads each line like the strip's own row; the hover card has its own padding. With a
 * `client` (the strip), a line opens the goal's tasks in place instead of leaving the chat.
 */
export function ChatWorkLines({
  goals,
  inset,
  client
}: {
  goals: readonly ChatGoalWork[]
  inset: boolean
  client?: FleetTrackersClient
}): React.JSX.Element | null {
  const t = useTranslate()
  const [openGoal, setOpenGoal] = useState<string | null>(null)
  if (!goals.length) {
    return null
  }
  return (
    <ul aria-label={t('fleet.sessionRecap.work', 'Work')}>
      {goals.map(({ goal, line, current }) => {
        const open = client !== undefined && openGoal === goal.id
        const Chevron = open ? ChevronDown : ChevronRight
        return (
          <li key={goal.id}>
            <button
              type="button"
              aria-expanded={client ? open : undefined}
              data-forca-chat-goal={goal.id}
              title={
                client
                  ? t('fleet.sessionRecap.showGoalTasks', "Show the goal's tasks")
                  : t('fleet.sessionRecap.openGoal', 'Open the goal page')
              }
              onClick={() =>
                client
                  ? setOpenGoal((was) => (was === goal.id ? null : goal.id))
                  : openFleetGoalPage(goal.id)
              }
              className={cn(
                'flex w-full min-w-0 gap-2 rounded-sm text-left text-[12px] hover:bg-accent/50',
                inset ? 'items-center px-3.5 py-1' : 'items-start px-1 py-0.5'
              )}
            >
              <Target
                className={cn('size-3.5 shrink-0 text-muted-foreground', !inset && 'mt-px')}
              />
              <span
                className={cn('size-2 shrink-0 rounded-full', goalDot(goal), !inset && 'mt-1')}
              />
              {inset ? (
                // The wide strip keeps the goal to one row.
                <>
                  <span className="max-w-[30%] shrink-0 truncate font-medium">{goal.name}</span>
                  {current ? <NowChip task={current} /> : null}
                  <span
                    className={cn(
                      'min-w-0 truncate text-muted-foreground',
                      current ? 'shrink-[2]' : 'flex-1'
                    )}
                  >
                    {line}
                  </span>
                  {current ? <span className="flex-1" /> : null}
                </>
              ) : (
                // The narrow hover card stacks name, task and line so none gets squeezed.
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate font-medium">{goal.name}</span>
                  {current ? <NowChip task={current} className="max-w-full self-start" /> : null}
                  <span className="text-muted-foreground">{line}</span>
                </span>
              )}
              <Chevron
                className={cn('size-3.5 shrink-0 text-muted-foreground', !inset && 'mt-px')}
              />
            </button>
            {open && client ? (
              <ChatGoalTaskList client={client} goalId={goal.id} current={current ?? null} />
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
