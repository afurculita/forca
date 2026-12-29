// Forca fork: a bot item's link to a Forca task (a `forca-task:///` link kept with its web links),
// and Move to Tasks, which makes a Local task from the item (fleet/plans/tasks-redesign.md).
import { useEffect, useState } from 'react'
import { ArrowRightLeft, ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { BotItemChipButton } from '@/components/bots/items/links/BotItemChipButton'
import { ActivityRowButton } from '@/components/bots/work/ActivityRowButton'
import { botTarget, callBotRpc, type BotRef } from '@/lib/bot-hosts'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { useTranslate } from '@/i18n/use-translate'
import { translate } from '@/i18n/i18n'
import type { Bot } from '../../../../../shared/bot-types'
import {
  formatBotItemNumber,
  isOpenBotItemStatus,
  type BotItem
} from '../../../../../shared/bots/items/bot-items'
import {
  fleetTaskUri,
  type FleetTask,
  type TrackerSource
} from '../../../../../shared/fleet/trackers/tracker-types'
import { refFromFleetTaskUri } from '../../../../../shared/fleet/trackers/fleet-task-status-match'
import { errorText, fleetTrackersClient } from '../fleet-trackers-client'
import { notifyFleetTasksChanged } from '../work/fleet-task-change-events'
import { openTaskInTasksTab } from '../tasks-tab/open-tasks-tab'
import { StatusIcon } from '../tasks-tab/ui/task-glyphs'

/** Tasks live on this computer, whichever host runs the bot. */
const tasks = () => fleetTrackersClient({ kind: 'local' })

export const isForcaTaskLink = (url: string): boolean => refFromFleetTaskUri(url) !== null

const read = new Map<string, Promise<FleetTask | null>>()

/** The linked task, read once per link; null while reading or when this computer lacks it. */
function useLinkedTask(url: string): FleetTask | null {
  const [task, setTask] = useState<FleetTask | null>(null)
  useEffect(() => {
    const ref = refFromFleetTaskUri(url)
    if (!ref) {
      return
    }
    let live = true
    let pending = read.get(url)
    if (!pending) {
      pending = tasks()
        .get(ref)
        .catch(() => null)
      read.set(url, pending)
    }
    void pending.then((found) => live && setTask(found))
    return () => {
      live = false
    }
  }, [url])
  return task
}

function openLinked(url: string, task: FleetTask | null): void {
  const ref = refFromFleetTaskUri(url)
  if (ref) {
    openTaskInTasksTab(ref, task?.key)
  }
}

/** The link as the item header's chip. */
export function BotItemTaskChip({ url }: { url: string }): React.JSX.Element {
  const t = useTranslate()
  const task = useLinkedTask(url)
  return (
    <BotItemTaskChipView
      label={task ? `${task.key} ${task.title}` : t('fleet.botTasks.link', 'Forca task')}
      task={task}
      tip={t('fleet.botTasks.openInTasks', 'Open in Tasks')}
      onOpen={() => openLinked(url, task)}
    />
  )
}

export function BotItemTaskChipView({
  label,
  task,
  tip,
  onOpen
}: {
  label: string
  task: Pick<FleetTask, 'status'> | null
  tip: string
  onOpen: () => void
}): React.JSX.Element {
  return (
    <BotItemChipButton
      icon={<StatusIcon status={task?.status} />}
      label={label}
      tip={tip}
      onClick={onOpen}
    />
  )
}

/** The link as a row of the item's Links list. */
export function BotItemTaskRow({ url }: { url: string }): React.JSX.Element {
  const t = useTranslate()
  const task = useLinkedTask(url)
  return (
    <div className="flex w-full min-w-0 rounded-sm hover:bg-accent">
      <ActivityRowButton
        nested={{ settled: false }}
        icon={<StatusIcon status={task?.status} />}
        title={task ? `${task.key} ${task.title}` : t('fleet.botTasks.link', 'Forca task')}
        meta={task?.status?.label}
        onClick={() => openLinked(url, task)}
      />
    </div>
  )
}

/** Makes a Local task from the item, links it back, closes the item as done and opens the task. */
export async function moveBotItemToTasks(
  bot: BotRef & Pick<Bot, 'name'>,
  item: Pick<BotItem, 'uid' | 'number' | 'title' | 'description'>,
  sourceId: string
): Promise<FleetTask> {
  const from = `Moved from ${bot.name}'s item ${formatBotItemNumber(item.number)}.`
  const body = [item.description?.trim(), from].filter(Boolean).join('\n\n')
  const task = await tasks().create('local', {
    sourceId,
    title: item.title,
    descriptionMarkdown: body
  })
  const uri = fleetTaskUri(task.ref)
  await callRuntimeRpc<unknown>(botTarget(bot), 'fleetTrackers.botItemLinkTask', {
    botId: bot.id,
    item: item.uid,
    ref: uri
  })
  await callBotRpc(bot, 'bots.items.owner.status', {
    botId: bot.id,
    items: [item.uid],
    status: 'done',
    comment: `Moved to Forca Tasks as ${task.key}.`
  })
  notifyFleetTasksChanged()
  openTaskInTasksTab(task.ref, task.key)
  return task
}

/** Projects that keep Local tasks on this computer; empty until read. */
function useTaskProjects(open: boolean): TrackerSource[] | null {
  const [sources, setSources] = useState<TrackerSource[] | null>(null)
  useEffect(() => {
    if (!open || sources) {
      return
    }
    let live = true
    tasks()
      .sources('local')
      .then((found) => live && setSources(found))
      .catch(() => live && setSources([]))
    return () => {
      live = false
    }
  }, [open, sources])
  return sources
}

/** Move to Tasks ▾ in the open item's header, for an open item that links no task yet. */
export function MoveToTasksButton({
  bot,
  item,
  disabled
}: {
  bot: Bot
  item: BotItem
  disabled: boolean
}): React.JSX.Element | null {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const projects = useTaskProjects(open)
  const linked = item.links.some((link) => link.kind === 'url' && isForcaTaskLink(link.ref))
  if (linked || !isOpenBotItemStatus(item.status)) {
    return null
  }
  const move = (sourceId: string): void => {
    setBusy(true)
    moveBotItemToTasks(bot, item, sourceId)
      .catch((caught: unknown) =>
        toast.error(
          translate('fleet.botTasks.moveFailed', 'Could not move it to Tasks: {{error}}', {
            error: errorText(caught)
          })
        )
      )
      .finally(() => setBusy(false))
  }
  return (
    <MoveToTasksMenu
      open={open}
      onOpenChange={setOpen}
      disabled={disabled || busy}
      projects={projects}
      onPick={move}
    />
  )
}

export function MoveToTasksMenu({
  open,
  onOpenChange,
  disabled,
  projects,
  onPick
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  disabled: boolean
  projects: readonly TrackerSource[] | null
  onPick: (sourceId: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <DropdownMenu open={!disabled && open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="xs" className="ml-auto shrink-0" disabled={disabled}>
          <ArrowRightLeft className="size-3 text-muted-foreground" />
          {t('fleet.botTasks.move', 'Move to Tasks')}
          <ChevronDown className="size-3 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {t('fleet.botTasks.moveInto', 'Into the project')}
        </DropdownMenuLabel>
        {projects === null ? (
          <DropdownMenuItem disabled>{t('fleet.botTasks.loading', 'Loading…')}</DropdownMenuItem>
        ) : projects.length === 0 ? (
          <DropdownMenuItem disabled>
            {t('fleet.botTasks.noProjects', 'No projects on this computer')}
          </DropdownMenuItem>
        ) : (
          projects.map((project) => (
            <DropdownMenuItem key={project.id} onSelect={() => onPick(project.id)}>
              <span className="min-w-0 flex-1 truncate">{project.label}</span>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
