// Forca fork: a goal's tasks, opened in place under the chat's goal line, so the user stays in the
// chat. A task opens its description, handoff note or answer box right here
// (fleet/plans/tasks-in-chat.md, phase 1).
import { useEffect, useState } from 'react'
import type React from 'react'
import { ExternalLink } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import {
  fleetTaskUri,
  type FleetTask,
  type FleetTaskRef,
  type FleetTaskSummary
} from '../../../../shared/fleet/trackers/tracker-types'
import { chatGoalGroups } from '../../../../shared/fleet/trackers/chat-goal-tasks'
import { markedHandoff } from '../../../../shared/fleet/trackers/phase-start'
import { isOpenDecision, workKind } from '../../../../shared/fleet/trackers/work-kinds'
import { errorText, type FleetTrackersClient } from '../trackers/fleet-trackers-client'
import { onFleetTasksChanged } from '../trackers/work/fleet-task-change-events'
import { CATEGORY_DOT } from '../trackers/task-page/FleetTaskList'
import { DecisionAnswerBox } from '../trackers/task-page/DecisionAnswerBox'
import { phaseTitle } from '../trackers/sidebar/SidebarGoalRow'
import { openFleetGoalPage, openFleetTaskPage } from '../trackers/sidebar/open-in-tasks'
import { TaskLinkMenu } from '../forca-url/copy-link/TaskLinkMenu'

type Detail = { task: FleetTask; handoff: string | null }

export function ChatTaskDetail({
  client,
  taskRef,
  onAnswered
}: {
  client: FleetTrackersClient
  taskRef: FleetTaskRef
  onAnswered: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [detail, setDetail] = useState<Detail | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    Promise.all([client.get(taskRef), client.comments(taskRef).catch(() => [])]).then(
      ([task, comments]) => live && setDetail({ task, handoff: markedHandoff(comments) }),
      (caught: unknown) => live && setError(errorText(caught))
    )
    return () => {
      live = false
    }
  }, [client, taskRef])
  if (error) {
    return <p className="ms-5 text-[11px] text-destructive">{error}</p>
  }
  if (!detail) {
    return (
      <p className="ms-5 text-[11px] text-muted-foreground">
        {t('fleet.chatTasks.loading', 'Loading…')}
      </p>
    )
  }
  const { task, handoff } = detail
  return (
    <div className="ms-5 mb-1 flex flex-col gap-1.5 border-s border-border ps-2 text-[12px]">
      {isOpenDecision(task) ? (
        <DecisionAnswerBox client={client} task={task} compact onAnswered={onAnswered} />
      ) : task.descriptionMarkdown.trim() ? (
        <div className="scrollbar-sleek max-h-40 overflow-auto text-foreground/90">
          <CommentMarkdownAsync content={task.descriptionMarkdown} />
        </div>
      ) : null}
      {handoff ? (
        <div className="rounded-md border border-primary/40 bg-primary/5 px-2 py-1">
          <span className="me-1.5 font-medium">{t('fleet.handoff.label', 'Handoff note')}</span>
          <CommentMarkdownAsync content={handoff} />
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => openFleetTaskPage(task.ref)}
        className="flex w-fit items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
      >
        {t('fleet.chatTasks.openTask', 'Open the task page')}
        <ExternalLink className="size-3" />
      </button>
    </div>
  )
}

function TaskRow({
  client,
  task,
  current,
  open,
  onToggle
}: {
  client: FleetTrackersClient
  task: FleetTaskSummary
  current: boolean
  open: boolean
  onToggle: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const category = task.status?.category ?? 'todo'
  const decision = isOpenDecision(task)
  return (
    <li>
      <TaskLinkMenu task={task}>
        <button
          type="button"
          aria-expanded={open}
          title={task.title}
          onClick={onToggle}
          data-forca-chat-task={task.key}
          className={cn(
            'flex w-full min-w-0 items-center gap-2 rounded-sm px-1.5 py-0.5 text-left text-[12px] hover:bg-accent/50',
            current &&
              'bg-status-success-background shadow-[inset_2px_0_0_var(--color-status-success)]'
          )}
        >
          <span
            className={cn(
              'size-1.5 shrink-0 rounded-full',
              current ? 'animate-pulse bg-status-success' : CATEGORY_DOT[category]
            )}
          />
          <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground">{task.key}</span>
          <span
            className={cn(
              'min-w-0 flex-1 truncate',
              category === 'done' && 'text-muted-foreground'
            )}
          >
            {workKind(task) === 'phase' ? phaseTitle(task) : task.title}
          </span>
          <span className="shrink-0 text-[11px] text-muted-foreground">
            {current
              ? t('fleet.chatTasks.now', 'this chat · now')
              : decision
                ? t('fleet.decision.answer', 'Answer')
                : (task.status?.label ?? '')}
          </span>
        </button>
      </TaskLinkMenu>
      {open ? <ChatTaskDetail client={client} taskRef={task.ref} onAnswered={onToggle} /> : null}
    </li>
  )
}

function Group({
  label,
  children
}: {
  label: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div>
      <div className="px-1.5 pt-1.5 pb-0.5 text-[10px] tracking-wide text-muted-foreground uppercase">
        {label}
      </div>
      <ul>{children}</ul>
    </div>
  )
}

export function ChatGoalTaskList({
  client,
  goalId,
  current
}: {
  client: FleetTrackersClient
  goalId: string
  current: FleetTaskSummary | null
}): React.JSX.Element {
  const t = useTranslate()
  const [tasks, setTasks] = useState<FleetTaskSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [openUri, setOpenUri] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  useEffect(() => onFleetTasksChanged(() => setReload((n) => n + 1)), [])
  useEffect(() => {
    let live = true
    client.scope({ kind: 'goal', id: goalId }).then(
      (scope) => live && setTasks(scope.tasks),
      (caught: unknown) => live && setError(errorText(caught))
    )
    return () => {
      live = false
    }
  }, [client, goalId, reload])
  const currentUri = current ? fleetTaskUri(current.ref) : null
  const row = (task: FleetTaskSummary): React.JSX.Element => {
    const uri = fleetTaskUri(task.ref)
    return (
      <TaskRow
        key={uri}
        client={client}
        task={task}
        current={uri === currentUri}
        open={openUri === uri}
        onToggle={() => setOpenUri((was) => (was === uri ? null : uri))}
      />
    )
  }
  const groups = tasks ? chatGoalGroups(tasks) : null
  return (
    <div data-forca-chat-goal-tasks={goalId} className="px-3.5 pb-1.5">
      {error ? <p className="text-[11px] text-destructive">{error}</p> : null}
      {groups ? (
        <>
          {groups.phases.length ? (
            <Group label={t('fleet.chatTasks.phases', 'Phases')}>{groups.phases.map(row)}</Group>
          ) : null}
          {groups.needsYou.length ? (
            <Group label={t('fleet.chatTasks.needsYou', 'Needs you')}>
              {groups.needsYou.map(row)}
            </Group>
          ) : null}
          {groups.other.length ? (
            <Group label={t('fleet.chatTasks.other', 'Other open tasks')}>
              {groups.other.map(row)}
            </Group>
          ) : null}
        </>
      ) : null}
      <div className="flex items-center gap-3 px-1.5 pt-1 text-[11px] text-muted-foreground">
        {groups?.doneOther ? (
          <span>
            {t('fleet.chatTasks.doneOther', '{{count}} other tasks done', {
              count: groups.doneOther
            })}
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => openFleetGoalPage(goalId)}
          className="ms-auto flex items-center gap-1 hover:text-foreground"
        >
          {t('fleet.chatTasks.openGoal', 'Open in Tasks')}
          <ExternalLink className="size-3" />
        </button>
      </div>
    </div>
  )
}
