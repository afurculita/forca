// Forca fork: the one quiet row at the top of a chat that says which task it works on
// (fleet/plans/tasks-redesign.md, In a chat). Drawn by ForcaChatTaskBar; fixtures draw it alone.
import type React from 'react'
import { Check, CircleDashed, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { ChatTaskBarTask } from '../../../../../shared/fleet/trackers/overview-types'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import { StatusIcon } from '../tasks-tab/ui/task-glyphs'
import { shownTaskTitle } from './ChatTaskPicker'

export type ChatTaskBarActions = {
  open: () => void
  work: () => void
  unlink: () => void
  review: () => void
  finish: () => void
  followUp: () => void
}

/** What the bar says for a moment after it made a task. */
export type ChatTaskFlash = { task: FleetTaskSummary; open: () => void }

const ROW = 'flex h-7 shrink-0 items-center gap-2 px-3 text-[12px] font-(family-name:--font-sans)'

export function ChatTaskBarRow({
  bar,
  canPick,
  actions,
  flash
}: {
  /** The chat's task; null when it is on none. */
  bar: ChatTaskBarTask | null
  /** The chat's project is known, so a task can be picked or made. */
  canPick: boolean
  actions: ChatTaskBarActions
  flash: ChatTaskFlash | null
}): React.JSX.Element {
  const t = useTranslate()
  const task = bar?.task ?? null
  const category = task?.status?.category
  return (
    <div data-forca-chat-task-bar-row="" className="shrink-0 border-b border-border/60">
      {task ? (
        <div className={ROW}>
          <button
            type="button"
            data-forca-chat-task={task.key}
            title={t('fleet.chatTask.openInTasks', 'Open in Tasks')}
            onClick={actions.open}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <StatusIcon status={task.status} />
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{task.key}</span>
            <span className="min-w-0 truncate font-medium">{shownTaskTitle(task.title)}</span>
            {bar?.phase ? (
              <span className="shrink-0 text-muted-foreground">
                {t('fleet.chatTask.phaseOf', 'phase {{n}} of {{of}}', {
                  n: bar.phase.n,
                  of: bar.phase.of
                })}
              </span>
            ) : null}
            {task.status?.label ? (
              <span className="shrink-0 text-muted-foreground">· {task.status.label}</span>
            ) : null}
          </button>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={t('fleet.chatTask.menu', 'Task actions')}
                className="size-5 shrink-0 text-muted-foreground"
              >
                <MoreHorizontal className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              <DropdownMenuItem onSelect={actions.open}>
                {t('fleet.chatTask.openInTasks', 'Open in Tasks')}
              </DropdownMenuItem>
              {canPick ? (
                <DropdownMenuItem onSelect={actions.work}>
                  {t('fleet.chatTask.switch', 'Switch task…')}
                </DropdownMenuItem>
              ) : null}
              {category === 'doing' ? (
                <DropdownMenuItem onSelect={actions.review}>
                  {t('fleet.chatTask.review', 'Mark in review')}
                </DropdownMenuItem>
              ) : null}
              {category !== 'done' ? (
                <DropdownMenuItem onSelect={actions.finish}>
                  {t('fleet.chatTask.finishMenu', 'Finish…')}
                </DropdownMenuItem>
              ) : null}
              {canPick ? (
                <DropdownMenuItem onSelect={actions.followUp}>
                  {t('fleet.chatTask.followUpMenu', 'New follow-up…')}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={actions.unlink}>
                {t('fleet.chatTask.unlink', 'Unlink from this chat')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : (
        <div className={cn(ROW, 'text-muted-foreground')}>
          <CircleDashed className="size-3 shrink-0" />
          <span className="truncate">{t('fleet.chatTask.none', 'Not on a task')}</span>
          {canPick ? (
            <Button
              variant="ghost"
              size="xs-compact"
              data-forca-chat-task-work=""
              onClick={actions.work}
              className="ml-auto text-foreground"
            >
              {t('fleet.chatTask.work', 'Work on a task…')}
            </Button>
          ) : null}
        </div>
      )}
      {flash ? (
        <div className={cn(ROW, 'h-6 text-[11.5px] text-muted-foreground')} role="status">
          <Check className="size-3 shrink-0 text-status-success" />
          <span className="shrink-0 font-mono text-[11px]">{flash.task.key}</span>
          <span className="min-w-0 truncate">{flash.task.title}</span>
          <Button variant="ghost" size="xs-compact" onClick={flash.open} className="ml-auto">
            {t('fleet.chatTask.open', 'Open')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
