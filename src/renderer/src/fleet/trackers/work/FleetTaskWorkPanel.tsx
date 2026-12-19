// Forca fork: the workspaces working on a task, with their live agent and PR state. A child
// workspace also shows its state word and finishing button (fleet/plans/child-workspaces.md, 5).
import { useMemo } from 'react'
import { ArrowUpRight, GitPullRequest } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { useWorktreeActivityStatuses } from '@/components/sidebar/workspace-card/activity/use-worktree-activity-statuses'
import { selectWorktreeCardReviewState } from '@/components/sidebar/workspace-card/review/worktree-card-review-resolution'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { isWorktreeRetiredByRemoval } from '../../../../../shared/worktree/removal/removal-visibility'
import type { Worktree } from '../../../../../shared/worktree/types'
import type { WorktreeStatus } from '../../../../../shared/worktree/row-display/worktree-status-rollup'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import { itemLinksTask, linkedFleetItems } from './fleet-task-links'
import { ChildFinishButton, ChildWordLabel } from '../../spaces/ChildFinish'
import { useOwnChildStatuses } from '../../spaces/use-own-child-statuses'
import type { ChildStatus } from '../../spaces/child-finish'

type Tone = 'warning' | 'success' | 'destructive' | 'secondary' | 'outline'

/** The agent state in plain words; "Needs you" when it waits for an answer or approval. */
export function agentStateLabel(status: WorktreeStatus | undefined): { label: string; tone: Tone } {
  switch (status) {
    case 'permission':
      return { label: 'Needs you', tone: 'warning' }
    case 'working':
    case 'monitoring':
      return { label: 'Working', tone: 'secondary' }
    case 'failed':
      return { label: 'Failed', tone: 'destructive' }
    case 'done':
    case 'interrupted':
    case 'unconfirmed':
      return { label: 'Agent finished', tone: 'outline' }
    case 'active':
    case 'inactive':
    case undefined:
      return { label: 'Idle', tone: 'outline' }
  }
}

const PR_LABEL: Record<string, string> = {
  open: 'PR open',
  draft: 'PR draft',
  merged: 'PR merged',
  closed: 'PR closed'
}

/** Workspaces that link this task, archived ones last. */
export function useTaskWorkspaces(task: Pick<FleetTaskSummary, 'ref' | 'url'>): Worktree[] {
  const worktreesByRepo = useAppStoreKey('worktreesByRepo')
  return useMemo(
    () =>
      Object.values(worktreesByRepo)
        .flat()
        .filter(
          (worktree) =>
            !isWorktreeRetiredByRemoval(worktree) &&
            linkedFleetItems(worktree).some((item) => itemLinksTask(item, task))
        )
        .sort((a, b) => Number(a.isArchived) - Number(b.isArchived)),
    [task, worktreesByRepo]
  )
}

function WorkRow({
  worktree,
  status,
  child
}: {
  worktree: Worktree
  status: WorktreeStatus | undefined
  /** Set when the workspace is a child: its word and finishing button. */
  child: ChildStatus | undefined
}): React.JSX.Element {
  const repo = useAppStoreKey('repos', (repos) =>
    repos.find((candidate) => candidate.id === worktree.repoId)
  )
  const review = useAppStoreFields(['hostedReviewCache', 'prCache', 'settings'], (state) =>
    selectWorktreeCardReviewState(state, worktree, repo)
  )
  const agent = agentStateLabel(status)
  return (
    <li data-forca-task-work={worktree.id} className="flex items-center gap-2 px-3 py-2 text-sm">
      <span className="min-w-0 flex-1 truncate text-foreground">{worktree.displayName}</span>
      <span className="hidden max-w-40 truncate text-xs text-muted-foreground sm:block">
        {repo?.displayName}
      </span>
      {worktree.isArchived ? (
        <Badge variant="outline">Archived</Badge>
      ) : child?.word ? (
        <ChildWordLabel status={child} />
      ) : (
        <Badge variant={agent.tone}>{agent.label}</Badge>
      )}
      {review ? (
        <Badge variant={review === 'merged' ? 'success' : 'outline'}>
          <GitPullRequest />
          {PR_LABEL[review] ?? review}
        </Badge>
      ) : null}
      {child && !worktree.isArchived ? (
        <ChildFinishButton status={child} childId={worktree.id} withCount place="task" />
      ) : null}
      <Button
        variant="ghost"
        size="xs"
        disabled={worktree.isArchived}
        onClick={() => activateAndRevealWorktree(worktree.id)}
      >
        <ArrowUpRight />
        Open
      </Button>
    </li>
  )
}

export function FleetTaskWorkPanel({
  task
}: {
  task: Pick<FleetTaskSummary, 'ref' | 'url'>
}): React.JSX.Element | null {
  const worktrees = useTaskWorkspaces(task)
  const ids = useMemo(() => worktrees.map((worktree) => worktree.id), [worktrees])
  const statuses = useWorktreeActivityStatuses(ids)
  const children = useOwnChildStatuses(ids)
  if (worktrees.length === 0) {
    return null
  }
  return (
    <section aria-label="Work" className="space-y-1.5">
      <h3 className="text-sm font-medium text-foreground">Work</h3>
      <ul className="divide-y divide-border/50 rounded-md border border-border/50">
        {worktrees.map((worktree) => (
          <WorkRow
            key={worktree.id}
            worktree={worktree}
            status={statuses.get(worktree.id)}
            child={children.get(worktree.id)}
          />
        ))}
      </ul>
    </section>
  )
}
