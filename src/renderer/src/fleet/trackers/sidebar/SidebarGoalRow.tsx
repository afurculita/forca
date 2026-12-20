// Forca fork: one goal in the sidebar's Work section: progress, what is left, and its phases, with
// Start on the next one, and Approve or Send back while it is a draft (work-in-forca.md, A, B, D).
import type React from 'react'
import { ChevronDown, ChevronRight, Play } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import {
  fleetTaskUri,
  type FleetTaskRef,
  type FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { SidebarGoal } from '../../../../../shared/fleet/trackers/sidebar-work'
import { isDraftGoal } from '../../../../../shared/fleet/trackers/goal-types'
import type { FleetTrackersClient } from '../fleet-trackers-client'
import { GoalApprovalBox } from './GoalApprovalBox'
import { CATEGORY_DOT } from '../task-page/FleetTaskList'
import { goalDot } from '../task-page/use-fleet-goals'
import { progressPercent } from '../overview/ProgressCard'
import { openFleetGoalPage, openFleetTaskPage } from './open-in-tasks'

/** "Work in Forca phase A: Work in the sidebar" reads "A · Work in the sidebar" under its goal. */
export function phaseTitle(task: FleetTaskSummary): string {
  const match = /phase ([A-Z0-9]+):\s*(.+)$/i.exec(task.title)
  return match ? `${match[1]} · ${match[2]}` : task.title
}

function PhaseRow({
  phase,
  canStart,
  onStart
}: {
  phase: FleetTaskSummary
  canStart: boolean
  onStart: (ref: FleetTaskRef) => void
}): React.JSX.Element {
  const t = useTranslate()
  const category = phase.status?.category
  return (
    <div className="group/phase flex h-6 min-w-0 items-center rounded-md text-foreground/85 hover:bg-accent/60 hover:text-foreground">
      <button
        type="button"
        title={phase.title}
        onClick={() => openFleetTaskPage(phase.ref)}
        className="flex min-w-0 flex-1 items-center gap-1.5 px-1.5 py-0.5 text-left text-[12px]"
      >
        <span className={cn('size-1.5 shrink-0 rounded-full', CATEGORY_DOT[category ?? 'todo'])} />
        <span
          className={cn('min-w-0 flex-1 truncate', category === 'done' && 'text-muted-foreground')}
        >
          {phaseTitle(phase)}
        </span>
        {category === 'doing' ? (
          <span className="shrink-0 text-[11px] text-muted-foreground">
            {t('fleet.sidebarWork.now', 'now')}
          </span>
        ) : null}
      </button>
      {canStart ? (
        <button
          type="button"
          data-forca-start-phase
          title={t(
            'fleet.sidebarWork.startTitle',
            'Open a new chat for this phase in a child workspace'
          )}
          onClick={() => onStart(phase.ref)}
          className="me-1 flex shrink-0 items-center gap-0.5 rounded border border-border bg-background px-1.5 text-[10.5px] text-foreground hover:bg-muted"
        >
          {t('fleet.sidebarWork.start', 'Start in a child')}
          <Play className="size-2.5" />
        </button>
      ) : null}
    </div>
  )
}

export function SidebarGoalRow({
  client,
  work,
  expanded,
  onToggle,
  onStart
}: {
  client: FleetTrackersClient
  work: SidebarGoal
  expanded: boolean
  onToggle: () => void
  onStart: (ref: FleetTaskRef) => void
}): React.JSX.Element {
  const t = useTranslate()
  const { goal, progress, line, phases, startable } = work
  const startUri = startable ? fleetTaskUri(startable.ref) : null
  const draft = isDraftGoal(goal) && !goal.done
  // "3 of 4 phases" repeats the count; the line shows only when it says more.
  const extra = line.includes(' · ')
  return (
    <div className="py-0.5" data-forca-sidebar-goal={goal.id}>
      <div className="flex h-7 min-w-0 items-center gap-1.5 rounded-md px-1.5 hover:bg-accent/60">
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={
            expanded
              ? t('fleet.sidebarWork.hidePhases', 'Hide phases')
              : t('fleet.sidebarWork.showPhases', 'Show phases')
          }
          disabled={!phases.length}
          onClick={onToggle}
          className="grid size-3.5 shrink-0 place-items-center rounded text-muted-foreground/70 hover:text-foreground disabled:invisible"
        >
          {expanded ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
        </button>
        <button
          type="button"
          title={t('fleet.sidebarWork.openGoal', 'Open its page')}
          onClick={() => openFleetGoalPage(goal.id)}
          className="flex h-full min-w-0 flex-1 items-center gap-1.5 text-left text-[12.5px] text-foreground/90 hover:text-foreground"
        >
          <span className="min-w-0 flex-1 truncate font-medium">{goal.name}</span>
          {draft ? (
            <span className="shrink-0 rounded bg-status-warning-background px-1 text-[10px] text-status-warning-text">
              {goal.sentBack
                ? t('fleet.goalApproval.sentBackChip', 'sent back')
                : t('fleet.goalApproval.draftChip', 'draft')}
            </span>
          ) : null}
          <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground/70">
            {progress.done}/{progress.total}
          </span>
        </button>
      </div>
      <div className="ps-[26px] pe-1.5 pb-1" title={line}>
        <span
          className="block h-[3px] w-full overflow-hidden rounded-full bg-foreground/10"
          role="progressbar"
          aria-label={line}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent(progress)}
        >
          <span
            className={cn('block h-full rounded-full', goalDot(goal))}
            style={{ width: `${progressPercent(progress)}%` }}
          />
        </span>
        {extra ? (
          <div className="truncate pt-1 text-[11px] text-muted-foreground/70">{line}</div>
        ) : null}
        {draft ? (
          <div className="pt-1.5">
            <GoalApprovalBox client={client} goal={goal} compact />
          </div>
        ) : null}
      </div>
      {expanded && phases.length ? (
        <div className="ms-[13px] mb-1 border-s border-border/50 ps-1.5">
          {phases.map((phase) => (
            <PhaseRow
              key={fleetTaskUri(phase.ref)}
              phase={phase}
              canStart={fleetTaskUri(phase.ref) === startUri}
              onStart={onStart}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
