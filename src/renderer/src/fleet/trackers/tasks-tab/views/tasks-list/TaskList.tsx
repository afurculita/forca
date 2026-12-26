// Forca fork: the Tasks view's grouped list (fleet/plans/tasks-redesign.md, "Tasks"; mockup
// screen 4). j and k move, Enter opens; Backlog folds away in each group.
import { useEffect, useMemo, useRef, useState } from 'react'
import type React from 'react'
import { GitCommitHorizontal } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { isForUser } from '../../../../../../../shared/fleet/trackers/needs-you'
import type { TaskActor } from '../../../../../../../shared/fleet/trackers/task-history'
import {
  fleetTaskUri,
  type FleetTaskSummary
} from '../../../../../../../shared/fleet/trackers/tracker-types'
import { isOpenTask, workKind } from '../../../../../../../shared/fleet/trackers/work-kinds'
import { ActorBadge, KindIcon, PhaseBar, StatusIcon, formatWhen } from '../../ui/task-glyphs'
import { taskTitle } from '../task-title'
import { isTypingTarget } from '../tab-keys'
import type { TaskGroup } from './task-list-model'

const GROUP_ROWS = 10

/** What a row adds to its task: the agent on it and its commits. */
export type TaskRowFacts = {
  agents: ReadonlyMap<string, TaskActor>
  commits: ReadonlyMap<string, number>
  phaseNumbers: ReadonlyMap<string, number>
}

/** "Tasks redesign phase 2: Tasks tab" under its plan reads "Tasks tab"; its number is the mark. */
function rowTitle(task: FleetTaskSummary, inPlan: boolean): string {
  const title = taskTitle(task.title)
  if (!inPlan || workKind(task) !== 'phase') {
    return title
  }
  const rest = title.replace(/^.*?\bphase\s+\d+\s*:\s*/i, '')
  return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : title
}

function TaskRow({
  task,
  facts,
  inPlan,
  selected,
  onOpen
}: {
  task: FleetTaskSummary
  facts: TaskRowFacts
  inPlan: boolean
  selected: boolean
  onOpen: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const open = isOpenTask(task)
  const kind = workKind(task)
  const agent = facts.agents.get(fleetTaskUri(task.ref))
  const commits = facts.commits.get(task.key.toUpperCase()) ?? 0
  const waits = task.planning?.blocked
    ? (task.planning.waitsOn.find((entry) => entry.done !== true)?.key ?? null)
    : null
  const from = task.planning?.cameFrom?.key ?? null
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (selected) {
      ref.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [selected])
  return (
    <button
      ref={ref}
      type="button"
      data-forca-task-row={task.key}
      data-current={selected ? 'true' : undefined}
      onClick={onOpen}
      className={cn(
        'flex w-full min-w-0 items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-accent',
        selected && 'bg-accent',
        !open && 'text-muted-foreground'
      )}
    >
      <StatusIcon status={task.status} />
      <span className="w-14 shrink-0 font-mono text-2xs text-muted-foreground">{task.key}</span>
      <KindIcon kind={kind} phase={facts.phaseNumbers.get(task.ref.id)} open={open} />
      <span className="min-w-0 truncate">{rowTitle(task, inPlan)}</span>
      <span className="ms-auto flex shrink-0 items-center gap-2.5 text-xs text-muted-foreground">
        {waits ? (
          <span>{t('fleet.tasksList.waitsOn', 'waits on {{key}}', { key: waits })}</span>
        ) : from && kind === 'follow-up' ? (
          <span>{t('fleet.tasksList.from', 'from {{key}}', { key: from })}</span>
        ) : null}
        {agent ? <ActorBadge actor={agent} /> : null}
        {commits ? (
          <span className="inline-flex items-center gap-0.5 tabular-nums">
            <GitCommitHorizontal aria-hidden className="size-3.5" />
            {commits}
          </span>
        ) : null}
        {open && isForUser(task) ? (
          <span className="inline-flex h-[19px] items-center rounded-full border border-status-warning-border bg-status-warning-background px-2 text-2xs whitespace-nowrap text-status-warning-text">
            {t('fleet.tasksList.needsYou', 'needs you')}
          </span>
        ) : null}
        <span className="w-16 text-end whitespace-nowrap">
          {formatWhen(task.updatedAt ?? task.createdAt)}
        </span>
      </span>
    </button>
  )
}

function GroupHead({
  group,
  first
}: {
  group: TaskGroup
  first: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  if (group.title === null) {
    return null
  }
  const done = group.phases.filter((phase) => phase === 'done').length
  return (
    <div
      className={cn(
        'mt-1 flex min-w-0 items-center gap-2.5 px-2 pt-2 pb-1 text-xs font-semibold',
        !first && 'border-t border-border'
      )}
    >
      <span className="truncate">{group.title}</span>
      {group.sub ? (
        <span className="truncate font-normal text-muted-foreground">{group.sub}</span>
      ) : null}
      {group.phases.length === 0 ? (
        <span className="font-normal text-muted-foreground">
          {t('fleet.tasksList.openCount', '{{count}} open', { count: group.open })}
        </span>
      ) : null}
      <span className="ms-auto flex shrink-0 items-center gap-2 font-normal text-muted-foreground">
        {group.phases.length ? (
          <>
            <PhaseBar phases={group.phases} />
            {t('fleet.tasksList.phasesDone', '{{done}} of {{total}}', {
              done,
              total: group.phases.length
            })}
          </>
        ) : group.rows.length === 0 && group.backlog.length ? (
          t('fleet.tasksList.allBacklog', 'all Backlog')
        ) : null}
      </span>
    </div>
  )
}

export function TaskList({
  groups,
  facts,
  onOpen,
  emptyText
}: {
  groups: TaskGroup[]
  facts: TaskRowFacts
  onOpen: (task: FleetTaskSummary) => void
  emptyText: string
}): React.JSX.Element {
  const t = useTranslate()
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(new Set())
  const [more, setMore] = useState<ReadonlySet<string>>(new Set())
  const [selected, setSelected] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const toggle = (set: ReadonlySet<string>, id: string): Set<string> => {
    const next = new Set(set)
    if (next.has(id)) {
      next.delete(id)
    } else {
      next.add(id)
    }
    return next
  }
  const shown = useMemo(
    () =>
      groups.map((group) => {
        const rows = more.has(group.id) ? group.rows : group.rows.slice(0, GROUP_ROWS)
        return {
          group,
          rows: unfolded.has(group.id) ? [...rows, ...group.backlog] : rows,
          hidden: group.rows.length - rows.length
        }
      }),
    [groups, more, unfolded]
  )
  const flat = useMemo(() => shown.flatMap((entry) => entry.rows), [shown])

  const flatRef = useRef(flat)
  flatRef.current = flat
  const selectedRef = useRef(selected)
  selectedRef.current = selected
  const openRef = useRef(onOpen)
  openRef.current = onOpen
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (
        !['j', 'k', 'Enter'].includes(event.key) ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isTypingTarget(event.target)
      ) {
        return
      }
      const tab = rootRef.current?.closest('[data-forca-tasks-tab]')
      if (!tab || !tab.contains(document.activeElement)) {
        return
      }
      const list = flatRef.current
      const index = list.findIndex((task) => fleetTaskUri(task.ref) === selectedRef.current)
      if (event.key === 'Enter') {
        const task = list[index]
        // A focused row's own Enter clicks it already.
        if (task && !(event.target instanceof HTMLButtonElement)) {
          event.preventDefault()
          openRef.current(task)
        }
        return
      }
      event.preventDefault()
      const next = event.key === 'j' ? Math.min(list.length - 1, index + 1) : Math.max(0, index - 1)
      const task = list[next]
      if (task) {
        setSelected(fleetTaskUri(task.ref))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      data-forca-task-list
      className="flex min-w-0 flex-col outline-none"
    >
      {shown.length === 0 ? (
        <p className="px-2 py-3 text-xs text-muted-foreground">{emptyText}</p>
      ) : null}
      {shown.map(({ group, rows, hidden }, index) => (
        <div key={group.id} className="flex min-w-0 flex-col">
          <GroupHead group={group} first={index === 0} />
          {rows.map((task) => {
            const uri = fleetTaskUri(task.ref)
            return (
              <TaskRow
                key={uri}
                task={task}
                facts={facts}
                inPlan={group.goalId !== null}
                selected={selected === uri}
                onOpen={() => {
                  setSelected(uri)
                  onOpen(task)
                }}
              />
            )
          })}
          {hidden > 0 || group.backlog.length ? (
            <div className="flex items-center gap-1 px-2 py-1 text-xs text-muted-foreground">
              {hidden > 0 ? (
                <button
                  type="button"
                  className="hover:text-foreground"
                  onClick={() => setMore(toggle(more, group.id))}
                >
                  {t('fleet.tasksList.showMore', 'Show {{count}} more', { count: hidden })}
                </button>
              ) : null}
              {hidden > 0 && group.backlog.length ? <span aria-hidden>·</span> : null}
              {group.backlog.length ? (
                <button
                  type="button"
                  aria-expanded={unfolded.has(group.id)}
                  className="hover:text-foreground"
                  onClick={() => setUnfolded(toggle(unfolded, group.id))}
                >
                  {unfolded.has(group.id)
                    ? t('fleet.tasksList.hideBacklog', '▾ hide Backlog')
                    : t('fleet.tasksList.inBacklog', '▸ {{count}} in Backlog', {
                        count: group.backlog.length
                      })}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  )
}
