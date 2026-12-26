// Forca fork: the sidebar's Work section for the current workspace's project: what is being worked
// on now, what needs the user, and the goals with their phases (fleet/plans/work-in-forca.md, A).
import { useMemo, useState } from 'react'
import type React from 'react'
import { ChevronDown, ChevronRight, FolderGit2, MessageSquare } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { Worktree } from '../../../../../shared/worktree/types'
import { fleetTaskUri } from '../../../../../shared/fleet/trackers/tracker-types'
import { needsYouKey } from '../../../../../shared/fleet/trackers/needs-you'
import { goalsByFeature } from '../../../../../shared/fleet/trackers/sidebar-work'
import { fleetTrackersClient } from '../fleet-trackers-client'
import { openFleetTasksPage } from './open-in-tasks'
import { SidebarDecisionRow } from './SidebarDecisionRow'
import { SidebarTaskRow } from './SidebarTaskRow'
import { SidebarGoalRow } from './SidebarGoalRow'
import { SidebarPlanApprovalRow } from './SidebarPlanApprovalRow'
import { startPhaseChat } from './start-phase-chat'
import { useActiveWorktree, useSidebarWork } from './use-sidebar-work'
import {
  SIDEBAR_COUNT,
  SIDEBAR_GROUP_LABEL,
  SIDEBAR_LIST,
  SIDEBAR_SECTION_LABEL
} from '../../spaces/sidebar-look'

const OPEN_KEY = 'forca.sidebarWork.open'
const NOW_LIMIT = 5
const NEEDS_YOU_LIMIT = 4
const GOAL_LIMIT = 5

function readOpen(): boolean {
  try {
    return window.localStorage.getItem(OPEN_KEY) !== '0'
  } catch {
    return true
  }
}

function Label({ children, count }: { children: React.ReactNode; count?: number }) {
  return (
    <div className={SIDEBAR_GROUP_LABEL}>
      {children}
      {count ? <span className={SIDEBAR_COUNT}>{count}</span> : null}
    </div>
  )
}

/** Where the task runs, as a quiet icon at the row's end; the words are its hover text. */
function ViaIcon({ via }: { via: 'chat' | 'workspace' }): React.JSX.Element {
  const t = useTranslate()
  const Icon = via === 'chat' ? MessageSquare : FolderGit2
  const label =
    via === 'chat'
      ? t('fleet.sidebarWork.viaChat', 'chat')
      : t('fleet.sidebarWork.viaWorkspace', 'workspace')
  return (
    <span title={label} aria-label={label} className="shrink-0 text-muted-foreground/50">
      <Icon aria-hidden className="size-3" />
    </span>
  )
}

function WorkBody({
  worktree,
  target
}: {
  worktree: Worktree
  target: RuntimeClientTarget
}): React.JSX.Element | null {
  const t = useTranslate()
  const { work, goals: allGoals } = useSidebarWork(worktree, target)
  const client = useMemo(() => fleetTrackersClient(target), [target])
  const [open, setOpen] = useState(readOpen)
  // Goals start folded, except the first one, which shows its phases.
  const [toggled, setToggled] = useState<ReadonlySet<string>>(new Set())
  const [showDone, setShowDone] = useState(false)
  if (!work || (!work.now.length && !work.needsYou.length && !work.goals.length)) {
    return null
  }
  const toggleOpen = (): void => {
    setOpen(!open)
    try {
      window.localStorage.setItem(OPEN_KEY, open ? '0' : '1')
    } catch {
      // Private storage: the choice lasts until the window closes.
    }
  }
  const expanded = (goalId: string, index: number) => (index === 0) !== toggled.has(goalId)
  const toggle = (goalId: string) => {
    const next = new Set(toggled)
    if (next.has(goalId)) {
      next.delete(goalId)
    } else {
      next.add(goalId)
    }
    setToggled(next)
  }
  const goals = showDone ? [...work.goals, ...work.doneGoals] : work.goals
  return (
    <section data-forca-sidebar-work aria-label={t('fleet.sidebarWork.title', 'Work')}>
      <button
        type="button"
        aria-expanded={open}
        onClick={toggleOpen}
        className={cn(SIDEBAR_SECTION_LABEL, 'group/work w-full hover:text-muted-foreground')}
      >
        {t('fleet.sidebarWork.title', 'Work')}
        {open ? (
          <ChevronDown className="size-3 opacity-0 transition-opacity group-hover/work:opacity-100" />
        ) : (
          <ChevronRight className="size-3" />
        )}
      </button>
      {open ? (
        <div className={cn(SIDEBAR_LIST, 'pb-1')}>
          {work.now.length ? (
            <>
              <Label>{t('fleet.sidebarWork.nowTitle', 'Now')}</Label>
              {work.now.slice(0, NOW_LIMIT).map(({ task, via }) => (
                <SidebarTaskRow
                  key={fleetTaskUri(task.ref)}
                  task={task}
                  note={<ViaIcon via={via} />}
                />
              ))}
            </>
          ) : null}
          {work.needsYou.length ? (
            <>
              <Label count={work.needsYou.length}>
                {t('fleet.sidebarWork.needsYou', 'Needs you')}
              </Label>
              {work.needsYou
                .slice(0, NEEDS_YOU_LIMIT)
                .map((item) =>
                  item.kind === 'plan' ? (
                    <SidebarPlanApprovalRow key={needsYouKey(item)} goal={item.goal} />
                  ) : item.kind === 'decision' ? (
                    <SidebarDecisionRow key={needsYouKey(item)} client={client} task={item.task} />
                  ) : (
                    <SidebarTaskRow key={needsYouKey(item)} task={item.task} badge />
                  )
                )}
              {work.needsYou.length > NEEDS_YOU_LIMIT ? (
                <button
                  type="button"
                  onClick={openFleetTasksPage}
                  className="flex h-6 items-center rounded-md px-1.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  {t('fleet.sidebarWork.more', '+{{count}} more', {
                    count: work.needsYou.length - NEEDS_YOU_LIMIT
                  })}
                </button>
              ) : null}
            </>
          ) : null}
          {goals.length ? (
            <Label count={work.goals.length}>{t('fleet.sidebarWork.goals', 'Plans')}</Label>
          ) : null}
          {goalsByFeature(goals.slice(0, showDone ? goals.length : GOAL_LIMIT)).map(
            ({ work: goal, heading }, index) => (
              <div key={goal.goal.id}>
                {heading ? (
                  <p className="truncate px-1.5 pt-1.5 text-2xs text-muted-foreground/70">
                    {allGoals.find((feature) => feature.id === heading)?.name ??
                      t('fleet.sidebarWork.unknownFeature', 'Unknown feature')}
                  </p>
                ) : null}
                <SidebarGoalRow
                  client={client}
                  work={goal}
                  expanded={expanded(goal.goal.id, index)}
                  onToggle={() => toggle(goal.goal.id)}
                  onStart={(ref) =>
                    void startPhaseChat({ target, worktreeId: worktree.id, ref, source: 'sidebar' })
                  }
                />
              </div>
            )
          )}
          {work.doneGoals.length || work.goals.length > GOAL_LIMIT ? (
            <button
              type="button"
              onClick={() => setShowDone(!showDone)}
              className="flex h-6 items-center rounded-md px-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              {showDone
                ? t('fleet.sidebarWork.fewerGoals', 'Show fewer')
                : t('fleet.sidebarWork.allGoals', 'Show all plans ({{count}})', {
                    count: work.goals.length + work.doneGoals.length
                  })}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

/** Nothing shows until a workspace is on screen and its project has tasks. */
export function FleetWorkSection(): React.JSX.Element | null {
  const worktree = useActiveWorktree()
  const target = useWorktreeRuntimeTarget(worktree?.id)
  return worktree && target ? <WorkBody worktree={worktree} target={target} /> : null
}
