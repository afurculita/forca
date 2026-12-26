// Forca fork (FOR-545): a task's page in the Tasks tab, from loaded data: head, the card that says
// where it stands, the live chats, its description and story, and the facts column
// (fleet/plans/tasks-redesign.md, Task page; mockup screen 8).
import { useMemo, useRef, useState } from 'react'
import type React from 'react'
import { Button } from '@/components/ui/button'
import { CommentMarkdownAsync } from '@/components/comment-markdown/comment-markdown-lazy'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { ChatFacts } from '../../../../../../../shared/fleet/trackers/chat-facts-types'
import type { TaskCommits } from '../../../../../../../shared/fleet/trackers/task-commits'
import type { CheckOutcome } from '../../../../../../../shared/fleet/trackers/task-history'
import { checkOf, decisionOf } from '../../../../../../../shared/fleet/trackers/task-structured'
import type {
  FleetTask,
  TaskComment,
  TaskStatus
} from '../../../../../../../shared/fleet/trackers/tracker-types'
import { workKind } from '../../../../../../../shared/fleet/trackers/work-kinds'
import { SectionLabel } from './task-page-parts'
import {
  handoffOf,
  isLiveChat,
  madeFrom,
  mainAction,
  planFacts,
  taskTotals,
  type MainAction,
  type TaskPageScope
} from './task-page-model'
import { buildStory } from './task-story'
import { TaskPageHeader, type TaskHeaderActions } from './TaskPageHeader'
import { TaskRail } from './TaskRail'
import { TaskStory } from './TaskStory'
import { CheckCard, DecisionCard, HandoffCard, LiveChatCard } from './TaskTopCard'

export type TaskPageActions = Omit<TaskHeaderActions, 'onMain' | 'onEdit'> & {
  onOpenTask: (key: string) => void
  onOpenChat: (sessionId: string) => void
  onStart: () => void
  onFinish: () => void
  onAnswer: (text: string) => Promise<boolean>
  onCheck: (outcome: CheckOutcome, note: string) => Promise<boolean>
  onComment: ((body: string) => Promise<boolean>) | null
}

/** Longer than this folds to a few lines with Show all. */
const LONG_DESCRIPTION = { lines: 4, chars: 320 }

function Description({ markdown }: { markdown: string }): React.JSX.Element {
  const t = useTranslate()
  const long =
    markdown.trim().split('\n').length > LONG_DESCRIPTION.lines ||
    markdown.length > LONG_DESCRIPTION.chars
  const [open, setOpen] = useState(!long)
  return (
    <section className="flex flex-col gap-1" data-forca-task-description>
      <SectionLabel>{t('fleet.taskPage.description', 'Description')}</SectionLabel>
      <div
        className={cn(
          'relative text-sm text-foreground',
          !open &&
            'max-h-24 overflow-hidden [mask-image:linear-gradient(to_bottom,black_60%,transparent)]'
        )}
      >
        <CommentMarkdownAsync content={markdown} />
      </div>
      {long ? (
        <Button
          variant="link-quiet"
          size="inline"
          className="self-start text-xs text-muted-foreground"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open
            ? t('fleet.taskPage.showLess', 'Show less')
            : t('fleet.taskPage.showAll', 'Show all')}
        </Button>
      ) : null}
    </section>
  )
}

export function TaskPageView({
  task,
  comments,
  commits,
  chats,
  scope,
  statuses,
  narrow,
  busy,
  summarizing,
  error,
  summaryPanel,
  renderEdit,
  renderLive,
  actions
}: {
  task: FleetTask
  comments: TaskComment[]
  commits: TaskCommits | null
  chats: ChatFacts[]
  scope: TaskPageScope | null
  statuses: TaskStatus[]
  narrow: boolean
  busy: boolean
  summarizing: boolean
  error: string | null
  summaryPanel?: React.ReactNode
  /** The full editor, shown from the ⋯ menu; absent when the task can't be edited here. */
  renderEdit?: (close: () => void) => React.ReactNode
  /** The live peek for one working chat. */
  renderLive: (chat: ChatFacts) => React.ReactNode
  actions: TaskPageActions
}): React.JSX.Element {
  const t = useTranslate()
  const [editing, setEditing] = useState(false)
  const firstOption = useRef<HTMLButtonElement>(null)
  const plan = useMemo(() => planFacts(task, scope), [task, scope])
  const children = useMemo(() => madeFrom(task, scope), [task, scope])
  const story = useMemo(
    () => buildStory({ task, comments, commits: commits?.commits ?? [], chats, children }),
    [task, comments, commits, chats, children]
  )
  const totals = taskTotals(chats, commits)
  const action = mainAction(task, chats)
  const done = task.status?.category === 'done'
  const kind = workKind(task)
  const notes = comments.map((c) => ({
    body: c.bodyMarkdown,
    createdAt: c.createdAt,
    actor: c.actor
  }))
  const decision =
    kind === 'decision' && !done
      ? decisionOf({ ...task, description: task.descriptionMarkdown, comments: notes })
      : undefined
  const check =
    kind === 'verify' && !done && !task.check?.result
      ? checkOf({ ...task, description: task.descriptionMarkdown })
      : undefined
  const working = chats.filter((chat) => chat.state === 'working' || chat.state === 'waiting')
  const openChat = chats.find(isLiveChat)
  const handoff = handoffOf(task, comments)

  const onMain = (main: MainAction) => {
    if (main.kind === 'answer') {
      firstOption.current?.scrollIntoView({ block: 'center' })
      firstOption.current?.focus()
    } else if (main.kind === 'open-chat') {
      actions.onOpenChat(main.sessionId)
    } else if (main.kind === 'start') {
      actions.onStart()
    } else {
      actions.onFinish()
    }
  }

  const top = decision ? (
    <DecisionCard decision={decision} onAnswer={actions.onAnswer} firstOptionRef={firstOption} />
  ) : check ? (
    <CheckCard check={check} onResult={actions.onCheck} />
  ) : working.length ? null : openChat ? (
    <LiveChatCard chat={openChat} onOpen={actions.onOpenChat} />
  ) : handoff ? (
    <HandoffCard handoff={handoff} />
  ) : null

  return (
    <div
      className="mx-auto flex w-full min-w-0 max-w-[68rem] flex-col gap-4 px-4 py-3"
      data-forca-task-page={task.key}
    >
      <TaskPageHeader
        task={task}
        plan={plan}
        totals={totals}
        action={action}
        statuses={statuses}
        busy={busy}
        summarizing={summarizing}
        actions={{
          ...actions,
          onMain,
          onEdit: renderEdit ? () => setEditing(true) : null
        }}
      />
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      <div
        className={cn(
          narrow ? 'flex flex-col gap-6' : 'grid grid-cols-[minmax(0,1fr)_15rem] items-start gap-6'
        )}
      >
        <div className="flex min-w-0 flex-col gap-4">
          {editing && renderEdit ? renderEdit(() => setEditing(false)) : null}
          {top}
          {working.length ? (
            <section className="flex flex-col gap-2" data-forca-task-live>
              <SectionLabel>
                {t('fleet.taskPage.live', 'Live')}
                {working.length > 1 ? (
                  <span className="font-normal tabular-nums">{working.length}</span>
                ) : null}
              </SectionLabel>
              {working.map((chat) => (
                <div key={chat.sessionId}>{renderLive(chat)}</div>
              ))}
            </section>
          ) : null}
          {summaryPanel}
          {task.descriptionMarkdown.trim() ? (
            <Description markdown={task.descriptionMarkdown} />
          ) : null}
          <TaskStory
            entries={story}
            ctx={{
              statuses,
              goals: scope?.goals ?? [],
              plan,
              onOpenTask: actions.onOpenTask,
              onOpenChat: actions.onOpenChat
            }}
            onComment={actions.onComment}
          />
        </div>
        <TaskRail
          task={task}
          plan={plan}
          statuses={statuses}
          busy={busy}
          chats={chats}
          childTasks={children}
          onStatus={actions.onStatus}
          onOpenTask={actions.onOpenTask}
          onOpenPlan={actions.onOpenPlan}
          onOpenChat={actions.onOpenChat}
        />
      </div>
    </div>
  )
}
