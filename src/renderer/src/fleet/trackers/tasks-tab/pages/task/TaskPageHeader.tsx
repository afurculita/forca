// Forca fork (FOR-545): the task page's head: where it sits (plan › phase › key), its title and
// facts, one main button and a menu with the rest (fleet/plans/tasks-redesign.md, Task page).
import type React from 'react'
import {
  Check,
  ChevronRight,
  ExternalLink,
  GitCommitHorizontal,
  Link2,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
  MoreHorizontal,
  Pencil,
  Play,
  Sparkles
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { AssignToBotSubmenu } from '@/fleet/trackers/bots/AssignToBotMenu'
import type {
  FleetTask,
  TaskStatus
} from '../../../../../../../shared/fleet/trackers/tracker-types'
import { workKind } from '../../../../../../../shared/fleet/trackers/work-kinds'
import { formatSpan, KindIcon, StatusIcon, statusId } from '../../ui/task-glyphs'
import { LinesChanged, rangeText } from './task-page-parts'
import { startedAt, type MainAction, type PlanFacts, type TaskTotals } from './task-page-model'

export type TaskHeaderActions = {
  onOpenPlan: (goalId: string) => void
  onMain: (action: MainAction) => void
  onStartWorkspace: (() => void) | null
  onStartChild: (() => void) | null
  onSummarize: (() => void) | null
  onEdit: (() => void) | null
  onStatus: ((statusId: string) => void) | null
  onCopyLink: () => void
  onOpenUrl: (() => void) | null
}

function MainButton({
  action,
  busy,
  onMain
}: {
  action: MainAction
  busy: boolean
  onMain: (action: MainAction) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [icon, label] =
    action.kind === 'answer'
      ? [<MessageSquare key="i" />, t('fleet.taskPage.answer', 'Answer')]
      : action.kind === 'open-chat'
        ? [
            <MessageSquare key="i" />,
            action.last
              ? t('fleet.taskPage.openLastChat', 'Open last chat')
              : t('fleet.taskPage.openChat', 'Open chat')
          ]
        : action.kind === 'start'
          ? [<Play key="i" />, t('fleet.taskPage.start', 'Start')]
          : [<Check key="i" />, t('fleet.taskPage.markDone', 'Mark done')]
  return (
    <Button
      size="sm"
      variant={action.kind === 'open-chat' && action.last ? 'outline' : 'default'}
      disabled={busy}
      data-forca-task-main={action.kind}
      onClick={() => onMain(action)}
    >
      {busy ? <Loader2 className="animate-spin" /> : icon}
      {label}
    </Button>
  )
}

function Crumb({
  task,
  plan,
  onOpenPlan,
  onCopyLink
}: {
  task: FleetTask
  plan: PlanFacts | null
  onOpenPlan: (goalId: string) => void
  onCopyLink: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const link = 'rounded-sm hover:text-foreground hover:underline underline-offset-4'
  return (
    <nav
      aria-label={t('fleet.taskPage.crumb', 'Where this task is')}
      className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground"
    >
      {plan ? (
        <>
          <button
            type="button"
            className={`${link} min-w-0 truncate`}
            onClick={() => onOpenPlan(plan.goal.id)}
          >
            {plan.goal.name}
          </button>
          <ChevronRight className="size-3 shrink-0" />
          {plan.phase ? (
            <>
              <button
                type="button"
                className={`${link} shrink-0`}
                onClick={() => onOpenPlan(plan.goal.id)}
              >
                {t('fleet.taskPage.phaseN', 'phase {{n}}', { n: plan.phase })}
              </button>
              <ChevronRight className="size-3 shrink-0" />
            </>
          ) : null}
        </>
      ) : null}
      <button
        type="button"
        className={`${link} shrink-0 font-mono`}
        title={t('fleet.taskPage.copyLink', 'Copy link')}
        onClick={onCopyLink}
      >
        {task.key}
      </button>
    </nav>
  )
}

export function TaskPageHeader({
  task,
  plan,
  totals,
  action,
  statuses,
  busy,
  summarizing,
  actions
}: {
  task: FleetTask
  plan: PlanFacts | null
  totals: TaskTotals
  action: MainAction | null
  statuses: TaskStatus[]
  busy: boolean
  summarizing: boolean
  actions: TaskHeaderActions
}): React.JSX.Element {
  const t = useTranslate()
  const done = task.status?.category === 'done'
  const kind = workKind(task)
  const begun = done || task.status?.category === 'doing'
  const range = begun
    ? rangeText(startedAt(task), done ? (task.doneAt ?? task.updatedAt) : null)
    : ''
  return (
    <header className="flex flex-col gap-1.5" data-forca-task-page-head>
      <Crumb
        task={task}
        plan={plan}
        onOpenPlan={actions.onOpenPlan}
        onCopyLink={actions.onCopyLink}
      />
      <div className="flex min-w-0 items-start gap-2">
        <h1 className="flex min-w-0 flex-1 items-center gap-1.5 text-lg font-semibold text-foreground">
          {kind && kind !== 'phase' ? <KindIcon kind={kind} open={!done} /> : null}
          <span className="min-w-0 break-words">{task.title}</span>
        </h1>
        {action ? <MainButton action={action} busy={busy} onMain={actions.onMain} /> : null}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('fleet.taskPage.more', 'More actions')}
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            {actions.onStartChild ? (
              <DropdownMenuItem onSelect={actions.onStartChild}>
                <MessageSquarePlus />
                {t('fleet.taskPage.startChat', 'Start in a child')}
              </DropdownMenuItem>
            ) : null}
            {actions.onStartWorkspace ? (
              <DropdownMenuItem onSelect={actions.onStartWorkspace}>
                <Play />
                {t('fleet.taskPage.startWorkspace', 'Start workspace')}
              </DropdownMenuItem>
            ) : null}
            {actions.onSummarize ? (
              <DropdownMenuItem disabled={summarizing} onSelect={actions.onSummarize}>
                {summarizing ? <Loader2 className="animate-spin" /> : <Sparkles />}
                {t('fleet.taskPage.summarize', 'Summarize')}
              </DropdownMenuItem>
            ) : null}
            {actions.onStatus && statuses.length ? (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <StatusIcon status={task.status} />
                  {t('fleet.taskPage.changeStatus', 'Change status')}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuRadioGroup
                    value={task.status?.id ?? ''}
                    onValueChange={actions.onStatus}
                  >
                    {statuses.map((status) => (
                      <DropdownMenuRadioItem key={status.id} value={status.id}>
                        {status.label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ) : null}
            {actions.onEdit ? (
              <DropdownMenuItem onSelect={actions.onEdit}>
                <Pencil />
                {t('fleet.taskPage.edit', 'Edit task')}
              </DropdownMenuItem>
            ) : null}
            {task.status?.category === 'done' ? null : <AssignToBotSubmenu task={task} />}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={actions.onCopyLink}>
              <Link2 />
              {t('fleet.taskPage.copyLink', 'Copy link')}
            </DropdownMenuItem>
            {actions.onOpenUrl ? (
              <DropdownMenuItem onSelect={actions.onOpenUrl}>
                <ExternalLink />
                {t('fleet.taskPage.openInTracker', 'Open in tracker')}
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <Badge variant={statusId(task.status) === 'done' ? 'success' : 'outline'}>
          <StatusIcon status={task.status} className="size-2.5" />
          {task.status?.label ?? t('fleet.taskPage.noStatus', 'No status')}
        </Badge>
        {range ? <span className="tabular-nums">{range}</span> : null}
        {totals.chats ? (
          <span className="tabular-nums">
            {totals.chats === 1
              ? t('fleet.taskPage.oneChat', '1 chat')
              : t('fleet.taskPage.chats', '{{count}} chats', { count: totals.chats })}
            {totals.chatMs ? ` · ${formatSpan(totals.chatMs)}` : ''}
          </span>
        ) : null}
        {totals.commits ? (
          <span className="inline-flex items-center gap-1 tabular-nums">
            <GitCommitHorizontal className="size-3.5" />
            {totals.commits === 1
              ? t('fleet.taskPage.oneCommit', '1 commit')
              : t('fleet.taskPage.commits', '{{count}} commits', { count: totals.commits })}
          </span>
        ) : null}
        <LinesChanged added={totals.added} removed={totals.removed} />
      </div>
    </header>
  )
}
