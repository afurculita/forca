// Forca fork: the "Work on a task" picker of a chat's task bar, also opened by `#` in the composer
// (fleet/plans/tasks-redesign.md, In a chat). Open tasks of the project: in progress and ready
// phases first, then the newest; plus "New task from this chat".
import { useMemo, useState } from 'react'
import type React from 'react'
import { Plus } from 'lucide-react'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command'
import { useTranslate } from '@/i18n/use-translate'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import { canStartPhase } from '../../../../../shared/fleet/trackers/phase-start'
import { isOpenTask, workKind } from '../../../../../shared/fleet/trackers/work-kinds'
import type { FleetTrackersClient } from '../fleet-trackers-client'
import { useFleetScope } from '../scope/use-fleet-scope'
import { StatusIcon } from '../tasks-tab/ui/task-glyphs'

const LIMIT = 60

/** A decision's or check's title without its "Decide:" or "Verify:". */
export function shownTaskTitle(title: string): string {
  return title.replace(/^\s*(?:decide|verify):\s*/i, '')
}

type Group = 'doing' | 'ready' | 'open'

const groupOf = (task: FleetTaskSummary): Group =>
  task.status?.category === 'doing'
    ? 'doing'
    : workKind(task) === 'phase' && canStartPhase(task)
      ? 'ready'
      : 'open'

/** Open work the agent can take: never a decision or check, which wait on the person. */
export function pickableTasks(
  tasks: readonly FleetTaskSummary[],
  query: string
): Record<Group, FleetTaskSummary[]> {
  const text = query.trim().toLowerCase()
  const matches = (task: FleetTaskSummary) =>
    !text ||
    (/^\d+$/.test(text)
      ? task.key.toLowerCase().endsWith(`-${text}`)
      : task.key.toLowerCase().includes(text) || task.title.toLowerCase().includes(text))
  const groups: Record<Group, FleetTaskSummary[]> = { doing: [], ready: [], open: [] }
  const newest = [...tasks].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
  for (const task of newest) {
    const kind = workKind(task)
    if (isOpenTask(task) && kind !== 'decision' && kind !== 'verify' && matches(task)) {
      groups[groupOf(task)].push(task)
    }
  }
  return {
    doing: groups.doing.slice(0, LIMIT),
    ready: groups.ready.slice(0, LIMIT),
    open: groups.open.slice(0, LIMIT)
  }
}

function TaskRow({ task, current }: { task: FleetTaskSummary; current: boolean }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      <StatusIcon status={task.status} />
      <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{task.key}</span>
      <span className="min-w-0 truncate">{shownTaskTitle(task.title)}</span>
      {current ? <span className="ml-auto shrink-0 text-xs text-muted-foreground">✓</span> : null}
    </span>
  )
}

export function ChatTaskPicker({
  client,
  projectId,
  currentKey,
  placeholder,
  onPick,
  onNew,
  onClose
}: {
  client: FleetTrackersClient
  projectId: string
  currentKey: string | null
  placeholder: string
  onPick: (task: FleetTaskSummary) => void
  /** Offers "New task from this chat", titled with what was typed. */
  onNew?: (title: string) => void
  onClose: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [query, setQuery] = useState('')
  const { data, loading } = useFleetScope(client, { kind: 'project', id: projectId })
  const groups = useMemo(() => pickableTasks(data?.tasks ?? [], query), [data, query])
  const heading: Record<Group, string> = {
    doing: t('fleet.chatTask.pickerDoing', 'In progress'),
    ready: t('fleet.chatTask.pickerReady', 'Ready phases'),
    open: t('fleet.chatTask.pickerOpen', 'Open')
  }
  const empty = !groups.doing.length && !groups.ready.length && !groups.open.length
  return (
    <Command
      shouldFilter={false}
      loop
      data-forca-chat-task-picker=""
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          onClose()
        }
      }}
      className="h-auto"
    >
      <CommandInput autoFocus value={query} onValueChange={setQuery} placeholder={placeholder} />
      <CommandList className="max-h-[min(360px,calc(100vh-200px))]">
        {empty && !loading ? (
          <CommandEmpty>{t('fleet.chatTask.pickerNone', 'No open task matches.')}</CommandEmpty>
        ) : null}
        {(['doing', 'ready', 'open'] as const).map((group) =>
          groups[group].length ? (
            <CommandGroup key={group} heading={heading[group]}>
              {groups[group].map((task) => (
                <CommandItem
                  key={task.key}
                  value={task.key}
                  onSelect={() => onPick(task)}
                  title={task.title}
                >
                  <TaskRow task={task} current={task.key === currentKey} />
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null
        )}
        {onNew ? (
          <CommandGroup>
            <CommandItem value="forca-new-task" onSelect={() => onNew(query.trim())}>
              <Plus className="size-3.5 text-muted-foreground" />
              <span className="truncate">
                {query.trim()
                  ? t('fleet.chatTask.pickerNewNamed', 'New task "{{title}}" from this chat', {
                      title: query.trim()
                    })
                  : t('fleet.chatTask.pickerNew', 'New task from this chat')}
              </span>
            </CommandItem>
          </CommandGroup>
        ) : null}
      </CommandList>
    </Command>
  )
}
