// Forca fork: the sidebar's Work section for the current workspace's project: what is being worked
// on now, what needs the user, and the goals with their phases (fleet/plans/work-in-forca.md, A).
import { useState } from 'react'
import type React from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { Worktree } from '../../../../../shared/worktree/types'
import {
  fleetTaskUri,
  type FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import { CATEGORY_DOT } from '../task-page/FleetTaskList'
import { KindBadge } from '../task-page/KindBadge'
import { openFleetTaskPage, openFleetTasksPage } from './open-in-tasks'
import { SidebarGoalRow } from './SidebarGoalRow'
import { startPhaseChat } from './start-phase-chat'
import { useActiveWorktree, useSidebarWork } from './use-sidebar-work'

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
    <div className="flex items-center px-2 pt-2 pb-0.5 text-[10.5px] font-medium text-muted-foreground">
      {children}
      {count ? <span className="ms-1 text-muted-foreground/70">{count}</span> : null}
    </div>
  )
}

/** Next to its badge, "Decide: which icon?" reads "which icon?". */
function withoutKindPrefix(title: string): string {
  const rest = title.replace(/^(decide|verify):\s*/i, '')
  return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : title
}

function TaskRow({
  task,
  note,
  badge
}: {
  task: FleetTaskSummary
  note?: string
  badge?: boolean
}): React.JSX.Element {
  return (
    <button
      type="button"
      title={task.title}
      onClick={() => openFleetTaskPage(task.ref)}
      className="flex w-full min-w-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-left text-[12.5px] hover:bg-accent hover:text-accent-foreground"
    >
      {badge ? (
        <KindBadge task={task} />
      ) : (
        <span
          className={cn(
            'size-1.5 shrink-0 rounded-full',
            CATEGORY_DOT[task.status?.category ?? 'todo']
          )}
        />
      )}
      {badge ? null : (
        <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground">{task.key}</span>
      )}
      <span className="min-w-0 flex-1 truncate">
        {badge ? withoutKindPrefix(task.title) : task.title}
      </span>
      {note ? <span className="shrink-0 text-[11px] text-muted-foreground">{note}</span> : null}
    </button>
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
  const { work } = useSidebarWork(worktree, target)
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
        className="flex w-full items-center gap-1 px-2 pt-3 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground/70 uppercase hover:text-muted-foreground"
      >
        {t('fleet.sidebarWork.title', 'Work')}
        {open ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
      </button>
      {open ? (
        <div className="px-1.5 pb-1">
          {work.now.length ? (
            <>
              <Label>{t('fleet.sidebarWork.nowTitle', 'Now')}</Label>
              {work.now.slice(0, NOW_LIMIT).map(({ task, via }) => (
                <TaskRow
                  key={fleetTaskUri(task.ref)}
                  task={task}
                  note={
                    via === 'chat'
                      ? t('fleet.sidebarWork.viaChat', 'chat')
                      : t('fleet.sidebarWork.viaWorkspace', 'workspace')
                  }
                />
              ))}
            </>
          ) : null}
          {work.needsYou.length ? (
            <>
              <Label count={work.needsYou.length}>
                {t('fleet.sidebarWork.needsYou', 'Needs you')}
              </Label>
              {work.needsYou.slice(0, NEEDS_YOU_LIMIT).map((task) => (
                <TaskRow key={fleetTaskUri(task.ref)} task={task} badge />
              ))}
              {work.needsYou.length > NEEDS_YOU_LIMIT ? (
                <button
                  type="button"
                  onClick={openFleetTasksPage}
                  className="px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                >
                  {t('fleet.sidebarWork.more', '+{{count}} more', {
                    count: work.needsYou.length - NEEDS_YOU_LIMIT
                  })}
                </button>
              ) : null}
            </>
          ) : null}
          {goals.length ? (
            <Label count={work.goals.length}>{t('fleet.sidebarWork.goals', 'Goals')}</Label>
          ) : null}
          {goals.slice(0, showDone ? goals.length : GOAL_LIMIT).map((goal, index) => (
            <SidebarGoalRow
              key={goal.goal.id}
              work={goal}
              expanded={expanded(goal.goal.id, index)}
              onToggle={() => toggle(goal.goal.id)}
              onStart={(ref) =>
                void startPhaseChat({ target, worktreeId: worktree.id, ref, source: 'sidebar' })
              }
            />
          ))}
          {work.doneGoals.length || work.goals.length > GOAL_LIMIT ? (
            <button
              type="button"
              onClick={() => setShowDone(!showDone)}
              className="px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
            >
              {showDone
                ? t('fleet.sidebarWork.fewerGoals', 'Show fewer')
                : t('fleet.sidebarWork.allGoals', 'Show all goals ({{count}})', {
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
