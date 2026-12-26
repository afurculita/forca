// Forca fork (FOR-545): the task page's facts column: details, its chats, and the tasks made from
// it. Drops under the main column when the tab is narrow.
import { useMemo } from 'react'
import type React from 'react'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { selectWorktreeCardReviewState } from '@/fleet/review/worktree-card-review-state'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import type { Worktree } from '../../../../../../../shared/worktree/types'
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import type {
  FleetTask,
  FleetTaskSummary,
  TaskStatus,
  WaitsOnTask
} from '../../../../../../../shared/fleet/trackers/tracker-types'
import { workKind } from '../../../../../../../shared/fleet/trackers/work-kinds'
import { useTaskWorkspaces } from '../../../work/FleetTaskWorkPanel'
import { ActorBadge, formatSpan, KindIcon, StatusIcon } from '../../ui/task-glyphs'
import { dateTimeText, SectionLabel } from './task-page-parts'
import { agentActor, chatLengthMs, childState, isLiveChat, type PlanFacts } from './task-page-model'

const LINK =
  'flex w-full min-w-0 items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs hover:bg-accent'

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[4.75rem_minmax(0,1fr)] items-center gap-2 py-0.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 text-foreground">{children}</span>
    </div>
  )
}

function TaskLink({
  task,
  onOpen
}: {
  task: Pick<WaitsOnTask, 'key' | 'title' | 'done'>
  onOpen: (key: string) => void
}): React.JSX.Element {
  const key = task.key
  return (
    <button
      type="button"
      disabled={!key}
      onClick={() => key && onOpen(key)}
      className="flex w-full min-w-0 items-center gap-1.5 rounded-sm text-left hover:underline underline-offset-4"
    >
      {key ? <span className="shrink-0 font-mono text-muted-foreground">{key}</span> : null}
      <span className={cn('min-w-0 truncate', task.done && 'text-muted-foreground')}>
        {task.title}
      </span>
    </button>
  )
}

const PR_LABEL: Record<string, string> = {
  open: 'PR open',
  draft: 'PR draft',
  merged: 'PR merged',
  closed: 'PR closed'
}

function WorkspaceFact({ worktree }: { worktree: Worktree }): React.JSX.Element {
  const repo = useAppStoreKey('repos', (repos) =>
    repos.find((candidate) => candidate.id === worktree.repoId)
  )
  const review = useAppStoreFields(['hostedReviewCache', 'prCache', 'settings'], (state) =>
    selectWorktreeCardReviewState(state, worktree, repo)
  )
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <button
        type="button"
        disabled={worktree.isArchived}
        onClick={() => activateAndRevealWorktree(worktree.id)}
        className="min-w-0 truncate text-left hover:underline underline-offset-4"
      >
        {worktree.displayName}
      </button>
      {worktree.branch ? (
        <span className="truncate font-mono text-2xs text-muted-foreground">
          {worktree.branch.replace(/^refs\/heads\//, '')}
        </span>
      ) : null}
      {review ? (
        <Badge variant={review === 'merged' ? 'success' : 'outline'} className="self-start">
          {PR_LABEL[review] ?? review}
        </Badge>
      ) : null}
    </span>
  )
}

function WorkspaceFacts({ task }: { task: FleetTask }): React.JSX.Element | null {
  const t = useTranslate()
  const worktrees = useTaskWorkspaces(task)
  if (worktrees.length === 0) {
    return null
  }
  return (
    <Fact label={t('fleet.taskPage.workspace', 'Workspace')}>
      <span className="flex flex-col gap-1.5">
        {worktrees.slice(0, 3).map((worktree) => (
          <WorkspaceFact key={worktree.id} worktree={worktree} />
        ))}
      </span>
    </Fact>
  )
}

export function TaskRail({
  task,
  plan,
  statuses,
  busy,
  chats,
  childTasks,
  onStatus,
  onOpenTask,
  onOpenPlan,
  onOpenChat
}: {
  task: FleetTask
  plan: PlanFacts | null
  statuses: TaskStatus[]
  busy: boolean
  chats: ChatFacts[]
  childTasks: FleetTaskSummary[]
  onStatus: ((statusId: string) => void) | null
  onOpenTask: (key: string) => void
  onOpenPlan: (goalId: string) => void
  onOpenChat: (sessionId: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const planning = task.planning
  const sortedChats = useMemo(
    () => [...chats].sort((a, b) => (a.startedAt ?? '').localeCompare(b.startedAt ?? '')),
    [chats]
  )
  const block = 'flex flex-col gap-1 border-b border-border pb-3 last:border-b-0'
  return (
    <aside className="flex min-w-0 flex-col gap-3" data-forca-task-rail>
      <section className={block}>
        <SectionLabel className="mb-0.5">{t('fleet.taskPage.details', 'Details')}</SectionLabel>
        <Fact label={t('fleet.taskPage.status', 'Status')}>
          {onStatus && statuses.length ? (
            <Select value={task.status?.id ?? ''} disabled={busy} onValueChange={onStatus}>
              <SelectTrigger
                size="sm"
                className="h-7 w-full"
                aria-label={t('fleet.taskPage.status', 'Status')}
              >
                <SelectValue placeholder={t('fleet.taskPage.status', 'Status')} />
              </SelectTrigger>
              <SelectContent>
                {statuses.map((status) => (
                  <SelectItem key={status.id} value={status.id}>
                    {status.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <StatusIcon status={task.status} />
              {task.status?.label ?? t('fleet.taskPage.noStatus', 'No status')}
            </span>
          )}
        </Fact>
        {plan ? (
          <Fact label={t('fleet.taskPage.plan', 'Plan')}>
            <button
              type="button"
              onClick={() => onOpenPlan(plan.goal.id)}
              className="min-w-0 truncate text-left hover:underline underline-offset-4"
            >
              {plan.goal.name}
              {plan.phase ? (
                <span className="text-muted-foreground"> · {`${plan.phase}/${plan.phases}`}</span>
              ) : null}
            </button>
          </Fact>
        ) : null}
        {plan?.feature ? (
          <Fact label={t('fleet.taskPage.feature', 'Feature')}>
            <span className="block truncate">{plan.feature.name}</span>
          </Fact>
        ) : null}
        {plan?.next ? (
          <Fact label={t('fleet.taskPage.next', 'Next')}>
            <TaskLink
              task={{
                key: plan.next.key,
                title: plan.next.title,
                done: plan.next.status?.category === 'done'
              }}
              onOpen={onOpenTask}
            />
          </Fact>
        ) : null}
        {planning?.waitsOn.length ? (
          <Fact label={t('fleet.taskPage.waitsOn', 'Waits on')}>
            <span className="flex flex-col gap-0.5">
              {planning.waitsOn.map((waits) => (
                <TaskLink key={waits.ref.id} task={waits} onOpen={onOpenTask} />
              ))}
            </span>
          </Fact>
        ) : null}
        {planning?.blockedReason ? (
          <Fact label={t('fleet.taskPage.blocked', 'Blocked')}>{planning.blockedReason}</Fact>
        ) : null}
        {planning?.cameFrom ? (
          <Fact label={t('fleet.taskPage.cameFrom', 'Came from')}>
            <TaskLink task={planning.cameFrom} onOpen={onOpenTask} />
          </Fact>
        ) : null}
        {task.labels.length ? (
          <Fact label={t('fleet.taskPage.labels', 'Labels')}>
            <span className="flex flex-wrap gap-1">
              {task.labels.map((label) => (
                <Badge key={label} variant="outline">
                  {label}
                </Badge>
              ))}
            </span>
          </Fact>
        ) : null}
        {task.assignee ? (
          <Fact label={t('fleet.taskPage.assignee', 'Assignee')}>{task.assignee.name}</Fact>
        ) : null}
        <WorkspaceFacts task={task} />
        {task.createdAt ? (
          <Fact label={t('fleet.taskPage.created', 'Created')}>
            <span className="tabular-nums">{dateTimeText(task.createdAt)}</span>
          </Fact>
        ) : null}
      </section>
      {sortedChats.length ? (
        <section className={block}>
          <SectionLabel className="mb-0.5">
            {t('fleet.taskPage.chatsTitle', 'Chats')}
            <span className="font-normal tabular-nums">{sortedChats.length}</span>
          </SectionLabel>
          {sortedChats.map((chat) => (
            <button
              key={chat.sessionId}
              type="button"
              className={LINK}
              onClick={() => onOpenChat(chat.sessionId)}
            >
              <ActorBadge actor={agentActor(chat.agent)} />
              <span className="min-w-0 flex-1 truncate text-foreground">
                {chat.title ?? t('fleet.taskPage.untitledChat', 'Chat')}
              </span>
              <span
                className={cn(
                  'shrink-0 text-2xs text-muted-foreground tabular-nums',
                  isLiveChat(chat) && 'text-foreground'
                )}
              >
                {isLiveChat(chat)
                  ? t('fleet.taskPage.chatLive', 'live')
                  : formatSpan(chatLengthMs(chat))}
              </span>
            </button>
          ))}
        </section>
      ) : null}
      {childTasks.length ? (
        <section className={block}>
          <SectionLabel className="mb-0.5">
            {t('fleet.taskPage.madeFrom', 'Made from this')}
            <span className="font-normal tabular-nums">{childTasks.length}</span>
          </SectionLabel>
          {childTasks.map((child) => {
            const state = childState(child)
            return (
              <button
                key={child.ref.id}
                type="button"
                className={LINK}
                onClick={() => onOpenTask(child.key)}
              >
                <KindIcon kind={workKind(child) ?? 'follow-up'} open={state.open} />
                <span className="min-w-0 flex-1 truncate text-foreground">{child.title}</span>
                <span
                  className={cn(
                    'shrink-0 text-2xs text-muted-foreground',
                    state.open && workKind(child) === 'decision' && 'text-status-warning-text'
                  )}
                >
                  {state.text}
                </span>
              </button>
            )
          })}
        </section>
      ) : null}
    </aside>
  )
}
