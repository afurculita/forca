// Forca fork: a bot home's Tasks section: the Forca tasks its chats are linked to, as Working,
// Needs you and Done recently; a row opens the task in the Tasks tab (tasks-redesign.md, "In bots").
import { useEffect, useMemo, useState } from 'react'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { formatUiShortTimeAgo } from '@/i18n/short-time-ago'
import { useNow } from '@/lib/window-activity/use-now'
import { BotPanelSection } from '@/components/bots/panel/BotPanelSection'
import type { Bot } from '../../../../../shared/bot-types'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import { botTaskGroups, type BotTaskGroups } from '../../../../../shared/fleet/trackers/bot-tasks'
import { onFleetTasksChanged } from '../work/fleet-task-change-events'
import { openTaskInTasksTab } from '../tasks-tab/open-tasks-tab'
import { StatusIcon } from '../tasks-tab/ui/task-glyphs'

/** The tasks this computer keeps that the bot's chats are linked to; null until the first read. */
function useBotTasks(bot: Pick<Bot, 'id' | 'chatSessionId'>): FleetTaskSummary[] | null {
  const [tasks, setTasks] = useState<FleetTaskSummary[] | null>(null)
  const { id, chatSessionId } = bot
  useEffect(() => {
    let live = true
    const read = (): void => {
      callRuntimeRpc<FleetTaskSummary[]>({ kind: 'local' }, 'fleetTrackers.botTasks', {
        botId: id,
        sessionIds: chatSessionId ? [chatSessionId] : []
      })
        .then((next) => live && setTasks(next))
        .catch(() => live && setTasks((kept) => kept ?? []))
    }
    read()
    const stop = onFleetTasksChanged(read)
    return () => {
      live = false
      stop()
    }
  }, [id, chatSessionId])
  return tasks
}

export function BotTasksSection({ bot }: { bot: Bot }): React.JSX.Element | null {
  const tasks = useBotTasks(bot)
  const groups = useMemo(() => (tasks ? botTaskGroups(tasks) : null), [tasks])
  return groups ? <BotTasksSectionView groups={groups} onOpen={openTask} /> : null
}

function openTask(task: FleetTaskSummary): void {
  openTaskInTasksTab(task.ref, task.key)
}

/** The section as shown; nothing when the bot has no tasks. */
export function BotTasksSectionView({
  groups,
  onOpen,
  now
}: {
  groups: BotTaskGroups
  onOpen: (task: FleetTaskSummary) => void
  /** Fixed for fixtures; the clock otherwise. */
  now?: number
}): React.JSX.Element | null {
  const t = useTranslate()
  const clock = useNow(60_000)
  const at = now ?? clock
  const count = groups.working.length + groups.needsYou.length + groups.done.length
  if (count === 0) {
    return null
  }
  const parts: [string, FleetTaskSummary[]][] = [
    [t('fleet.botTasks.needsYou', 'Needs you'), groups.needsYou],
    [t('fleet.botTasks.working', 'Working'), groups.working],
    [t('fleet.botTasks.doneRecently', 'Done recently'), groups.done]
  ]
  return (
    <BotPanelSection title={t('fleet.botTasks.title', 'Tasks')} summary={count}>
      {parts.map(([label, tasks]) =>
        tasks.length > 0 ? (
          <div key={label} className="flex flex-col">
            <div className="px-2 pt-1.5 pb-0.5 text-2xs text-muted-foreground">{label}</div>
            {tasks.map((task) => (
              <BotTaskRow key={task.key} task={task} now={at} onOpen={onOpen} />
            ))}
          </div>
        ) : null
      )}
    </BotPanelSection>
  )
}

function BotTaskRow({
  task,
  now,
  onOpen
}: {
  task: FleetTaskSummary
  now: number
  onOpen: (task: FleetTaskSummary) => void
}): React.JSX.Element {
  const locale = useIntlLocale()
  const changed = Date.parse(task.updatedAt ?? task.createdAt ?? '')
  return (
    <button
      type="button"
      title={`${task.key} ${task.title}`}
      className="flex h-7 w-full min-w-0 items-center gap-2 rounded-sm px-2 text-left hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      onClick={() => onOpen(task)}
    >
      <StatusIcon status={task.status} />
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{task.key}</span>
      <span className="min-w-0 flex-1 truncate text-[13px] text-foreground">{task.title}</span>
      {Number.isFinite(changed) ? (
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {formatUiShortTimeAgo(changed, locale, now)}
        </span>
      ) : null}
    </button>
  )
}
