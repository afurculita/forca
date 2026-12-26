// Forca fork: a draft plan under the sidebar's Needs you; it opens the plan page to read and approve
// (fleet/plans/tasks-redesign.md, "Now": the same list as the Now view).
import type React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import { openFleetGoalPage } from './open-in-tasks'

export function SidebarPlanApprovalRow({ goal }: { goal: FleetGoal }): React.JSX.Element {
  const t = useTranslate()
  return (
    <button
      type="button"
      title={goal.name}
      onClick={() => openFleetGoalPage(goal.id)}
      className="flex h-7 w-full min-w-0 items-center gap-2 rounded-md px-1.5 text-left text-[12.5px] text-foreground/85 hover:bg-accent/60 hover:text-foreground"
    >
      <span className="shrink-0 rounded bg-status-warning-background px-1 py-px text-3xs leading-[14px] font-medium text-status-warning-text">
        {t('fleet.sidebarWork.planTag', 'Plan')}
      </span>
      <span className="min-w-0 flex-1 truncate">{goal.name}</span>
    </button>
  )
}
