// Forca fork: one task in the Tasks overview, with its goal, project and live work.
import { GitPullRequest } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { cn } from '@/lib/class-names'
import { selectWorktreeCardReviewState } from '@/components/sidebar/workspace-card/review/worktree-card-review-resolution'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import type { Worktree } from '../../../../../shared/worktree/types'
import type { WorktreeStatus } from '../../../../../shared/worktree/row-display/worktree-status-rollup'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import { CATEGORY_DOT } from '../task-page/FleetTaskList'
import { goalDot } from '../task-page/use-fleet-goals'
import { agentStateLabel } from '../work/FleetTaskWorkPanel'
import { KindBadge } from '../task-page/KindBadge'
import { TaskLinkMenu } from '../../forca-url/copy-link/TaskLinkMenu'

const PR_LABEL: Record<string, string> = {
  open: 'PR open',
  draft: 'PR draft',
  merged: 'PR merged',
  closed: 'PR closed'
}

/** A workspace's agent and PR state; clicking it opens the workspace. */
export function WorkChip({
  worktree,
  status
}: {
  worktree: Worktree
  status: WorktreeStatus | undefined
}): React.JSX.Element {
  const repo = useAppStoreKey('repos', (repos) =>
    repos.find((candidate) => candidate.id === worktree.repoId)
  )
  const review = useAppStoreFields(['hostedReviewCache', 'prCache', 'settings'], (state) =>
    selectWorktreeCardReviewState(state, worktree, repo)
  )
  const agent = agentStateLabel(status)
  return (
    <button
      type="button"
      className="flex shrink-0 items-center gap-1 rounded-md hover:bg-accent"
      title={`Open ${worktree.displayName}`}
      onClick={(event) => {
        event.stopPropagation()
        activateAndRevealWorktree(worktree.id)
      }}
    >
      <Badge variant={agent.tone}>{agent.label}</Badge>
      {review ? (
        <Badge variant={review === 'merged' ? 'success' : 'outline'}>
          <GitPullRequest />
          {PR_LABEL[review] ?? review}
        </Badge>
      ) : null}
    </button>
  )
}

/** Why a task is blocked: the hand-written reason, or what it waits on. */
function blockedText(task: FleetTaskSummary): string | null {
  const planning = task.planning
  if (!planning?.blocked) {
    return null
  }
  const waiting = planning.waitsOn.filter((wait) => wait.done !== true)
  const waits = waiting.length
    ? `waits on ${waiting.map((wait) => wait.key ?? wait.ref.id).join(', ')}`
    : null
  return [planning.blockedReason, waits].filter(Boolean).join(' · ')
}

function dueText(due: string | null): { text: string; late: boolean } | null {
  if (!due) {
    return null
  }
  const today = new Date().toISOString().slice(0, 10)
  return { text: due < today ? `overdue ${due}` : `due ${due}`, late: due < today }
}

export function OverviewTaskRow({
  task,
  project,
  goal,
  worktrees,
  statuses,
  onOpen
}: {
  task: FleetTaskSummary
  project: string | undefined
  goal: FleetGoal | undefined
  worktrees: Worktree[]
  statuses: Map<string, WorktreeStatus>
  onOpen: () => void
}): React.JSX.Element {
  const blocked = blockedText(task)
  const due = task.status?.category === 'done' ? null : dueText(task.due)
  return (
    <li>
      <TaskLinkMenu task={task}>
        <div
          role="button"
          tabIndex={0}
          className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-accent/40"
          onClick={onOpen}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              onOpen()
            }
          }}
        >
          <span
            className={cn(
              'size-2 shrink-0 rounded-full',
              CATEGORY_DOT[task.status?.category ?? 'todo']
            )}
            title={task.status?.label}
          />
          <span className="w-16 shrink-0 truncate font-mono text-xs text-muted-foreground">
            {task.key}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <KindBadge task={task} />
              <span className="truncate text-sm text-foreground">{task.title}</span>
            </span>
            {blocked ? (
              <span className="block truncate text-xs text-destructive">{blocked}</span>
            ) : null}
          </span>
          {due ? (
            <span
              className={cn(
                'hidden shrink-0 text-xs md:block',
                due.late ? 'text-destructive' : 'text-muted-foreground'
              )}
            >
              {due.text}
            </span>
          ) : null}
          {worktrees.slice(0, 2).map((worktree) => (
            <WorkChip key={worktree.id} worktree={worktree} status={statuses.get(worktree.id)} />
          ))}
          {goal || task.planning?.goalId ? (
            <span className="hidden max-w-32 shrink-0 items-center gap-1 text-xs text-muted-foreground lg:flex">
              <span className={cn('size-2 shrink-0 rounded-full', goalDot(goal))} />
              <span className="truncate">{goal?.name ?? 'Unknown plan'}</span>
            </span>
          ) : null}
          <span className="hidden w-28 shrink-0 truncate text-right text-xs text-muted-foreground sm:block">
            {project}
          </span>
        </div>
      </TaskLinkMenu>
    </li>
  )
}
