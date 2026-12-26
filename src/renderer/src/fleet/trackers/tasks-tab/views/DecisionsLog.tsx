// Forca fork (FOR-547): the project's decision log (fleet/plans/tasks-redesign.md, "Decisions").
// Open questions first with their options as buttons, then every answered question and every
// "Decided" memory note by day, newest first. Each entry opens its task, else its chat.
import { useMemo, useState } from 'react'
import type React from 'react'
import { ChevronDown, Loader2, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import type { ChatFacts } from '../../../../../../shared/fleet/trackers/chat-facts-types'
import type { MemoryDecision } from '../../../../../../shared/fleet/trackers/decision-log-types'
import type { FleetGoal } from '../../../../../../shared/fleet/trackers/goal-types'
import type { FleetTaskSummary } from '../../../../../../shared/fleet/trackers/tracker-types'
import { isOpenTask } from '../../../../../../shared/fleet/trackers/work-kinds'
import { taskPageKey } from '../tasks-tab-keys'
import { DayHeading, localDay } from './feed-parts'
import { AskedEntry, MemoryEntry, OpenDecision, answerOf } from './DecisionEntries'

type Filter = 'open' | 'answered' | 'chats'

const ALL_FILTERS: Filter[] = ['open', 'answered', 'chats']

type Entry =
  | { kind: 'asked'; id: string; at: string; task: FleetTaskSummary }
  | { kind: 'memory'; id: string; at: string; decision: MemoryDecision }

export type DecisionsLogProps = {
  /** The project's Decide tasks, open and closed. */
  tasks: readonly FleetTaskSummary[]
  goals: readonly FleetGoal[]
  /** "Decided" memory notes; null while they load. */
  memory: readonly MemoryDecision[] | null
  /** Facts of the chats the entries name, by session id. */
  chats: ReadonlyMap<string, ChatFacts>
  narrow: boolean
  onOpenTask: (key: string) => void
  onOpenChat: (sessionId: string) => void
  /** Saves the answer; false when it failed (the caller says why). */
  onAnswer: (task: FleetTaskSummary, option: number) => Promise<boolean>
  now?: Date
}

function answeredAt(task: FleetTaskSummary): string {
  return (
    task.decision?.answer?.at ?? task.doneAt ?? task.updatedAt ?? task.createdAt ?? '1970-01-01'
  )
}

/** The chat that asked and who it was: the `asked` event, else the task's first chat. */
function goalOfKey(
  key: string | null,
  byKey: ReadonlyMap<string, FleetTaskSummary>,
  goals: ReadonlyMap<string, FleetGoal>
): FleetGoal | null {
  const goalId = key ? byKey.get(key)?.planning?.goalId : null
  return goalId ? (goals.get(goalId) ?? null) : null
}

export function DecisionsLog({
  tasks,
  goals,
  memory,
  chats,
  narrow,
  onOpenTask,
  onOpenChat,
  onAnswer,
  now
}: DecisionsLogProps): React.JSX.Element {
  const t = useTranslate()
  const [filters, setFilters] = useState<Filter[]>(ALL_FILTERS)
  const [planId, setPlanId] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const goalsById = useMemo(() => new Map(goals.map((goal) => [goal.id, goal])), [goals])
  const byKey = useMemo(() => new Map(tasks.map((task) => [task.key, task])), [tasks])
  const plans = useMemo(() => {
    const used = new Set<string>()
    for (const task of tasks) {
      if (task.planning?.goalId) {
        used.add(task.planning.goalId)
      }
    }
    for (const decision of memory ?? []) {
      const goal = goalOfKey(decision.taskKey, byKey, goalsById)
      if (goal) {
        used.add(goal.id)
      }
    }
    return goals.filter((goal) => used.has(goal.id))
  }, [byKey, goals, goalsById, memory, tasks])

  const needle = query.trim().toLowerCase()
  const matches = (...texts: (string | null | undefined)[]): boolean =>
    !needle || texts.some((text) => text?.toLowerCase().includes(needle))
  const inPlan = (key: string | null, goalId?: string | null): boolean =>
    planId === null || (goalId ?? goalOfKey(key, byKey, goalsById)?.id ?? null) === planId

  const open = tasks
    .filter((task) => isOpenTask(task))
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
  const shownOpen = filters.includes('open')
    ? open.filter(
        (task) =>
          inPlan(task.key, task.planning?.goalId) &&
          matches(task.title, task.key, ...(task.decision?.options ?? []))
      )
    : []

  const entries: Entry[] = [
    ...(filters.includes('answered')
      ? tasks
          .filter((task) => !isOpenTask(task))
          .filter(
            (task) =>
              inPlan(task.key, task.planning?.goalId) &&
              matches(task.title, task.key, answerOf(task))
          )
          .map((task): Entry => ({
            kind: 'asked',
            id: `task:${taskPageKey(task)}`,
            at: answeredAt(task),
            task
          }))
      : []),
    ...(filters.includes('chats')
      ? (memory ?? [])
          .filter(
            (decision) =>
              inPlan(decision.taskKey) &&
              matches(decision.text, decision.taskKey, decision.chatTitle)
          )
          .map((decision, index): Entry => ({
            kind: 'memory',
            id: `memory:${index}:${decision.at ?? ''}`,
            at: decision.at ?? '1970-01-01',
            decision
          }))
      : [])
  ].sort((a, b) => b.at.localeCompare(a.at))

  const days = new Map<string, Entry[]>()
  for (const entry of entries) {
    const day = localDay(entry.at) ?? 'unknown'
    days.set(day, [...(days.get(day) ?? []), entry])
  }

  const plan = planId ? goalsById.get(planId) : null
  const empty = shownOpen.length === 0 && entries.length === 0

  return (
    <div className={cn('flex flex-col gap-1 py-3', narrow ? 'px-3' : 'px-4')}>
      <div className="flex flex-wrap items-center gap-2 pb-1">
        <ToggleGroup
          type="multiple"
          variant="chip"
          size="xs"
          spacing={1.5}
          value={filters}
          onValueChange={(next) => setFilters(ALL_FILTERS.filter((entry) => next.includes(entry)))}
          aria-label={t('fleet.tasksTab.decisions.show', 'Show')}
        >
          <ToggleGroupItem value="open">
            {t('fleet.tasksTab.decisions.open', 'Open')}
            {open.length > 0 ? (
              <span className="tabular-nums text-status-warning-text">{open.length}</span>
            ) : null}
          </ToggleGroupItem>
          <ToggleGroupItem value="answered">
            {t('fleet.tasksTab.decisions.answered', 'Answered')}
          </ToggleGroupItem>
          <ToggleGroupItem value="chats">
            {t('fleet.tasksTab.decisions.fromChats', 'From chats')}
          </ToggleGroupItem>
        </ToggleGroup>
        {plans.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="xs" className="max-w-48 font-normal">
                <span className="truncate">
                  {plan?.name ?? t('fleet.tasksTab.decisions.plan', 'Plan')}
                </span>
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-w-72">
              <DropdownMenuRadioGroup
                value={planId ?? ''}
                onValueChange={(next) => setPlanId(next || null)}
              >
                <DropdownMenuRadioItem value="">
                  {t('fleet.tasksTab.decisions.allPlans', 'All plans')}
                </DropdownMenuRadioItem>
                <DropdownMenuSeparator />
                {plans.map((goal) => (
                  <DropdownMenuRadioItem key={goal.id} value={goal.id}>
                    <span className="truncate">{goal.name}</span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        <span className="flex-1" />
        <label className={cn('relative flex items-center', narrow ? 'w-full' : 'w-56')}>
          <Search
            aria-hidden
            className="pointer-events-none absolute start-2 size-3.5 text-muted-foreground"
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setQuery('')
                event.currentTarget.blur()
              }
            }}
            placeholder={t('fleet.tasksTab.decisions.search', 'Search decisions')}
            aria-label={t('fleet.tasksTab.decisions.search', 'Search decisions')}
            className="h-7 ps-7 text-xs"
          />
        </label>
      </div>

      {shownOpen.length > 0 ? (
        <section aria-label={t('fleet.tasksTab.decisions.waiting', 'Waiting on you')}>
          <h3 className="px-2.5 pt-2 pb-1 text-2xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t('fleet.tasksTab.decisions.waiting', 'Waiting on you')}
          </h3>
          <ul className="flex flex-col overflow-hidden rounded-md border border-border bg-card">
            {shownOpen.map((task) => (
              <OpenDecision
                key={taskPageKey(task)}
                task={task}
                plan={goalsById.get(task.planning?.goalId ?? '') ?? null}
                chats={chats}
                onOpenTask={onOpenTask}
                onAnswer={onAnswer}
              />
            ))}
          </ul>
        </section>
      ) : null}

      {[...days].map(([day, list]) => (
        <section key={day}>
          {day === 'unknown' ? (
            <h3 className="px-2.5 pt-3 pb-0.5 text-2xs font-medium uppercase tracking-wider text-muted-foreground">
              {t('fleet.tasksTab.feed.undated', 'Undated')}
            </h3>
          ) : (
            <DayHeading day={day} now={now} />
          )}
          <ul className="flex flex-col">
            {list.map((entry) =>
              entry.kind === 'asked' ? (
                <AskedEntry
                  key={entry.id}
                  task={entry.task}
                  plan={goalsById.get(entry.task.planning?.goalId ?? '') ?? null}
                  chats={chats}
                  onOpenTask={onOpenTask}
                />
              ) : (
                <MemoryEntry
                  key={entry.id}
                  decision={entry.decision}
                  plan={goalOfKey(entry.decision.taskKey, byKey, goalsById)}
                  chats={chats}
                  onOpenTask={onOpenTask}
                  onOpenChat={onOpenChat}
                />
              )
            )}
          </ul>
        </section>
      ))}

      {memory === null && filters.includes('chats') ? (
        <Loader2 className="m-2 size-4 animate-spin text-muted-foreground" />
      ) : empty ? (
        <p className="px-2.5 py-6 text-sm text-muted-foreground">
          {needle || planId
            ? t('fleet.tasksTab.decisions.noMatch', 'No decisions match.')
            : t(
                'fleet.tasksTab.decisions.none',
                'No decisions yet. Questions agents ask and "Decided" notes saved from chats show here.'
              )}
        </p>
      ) : null}
    </div>
  )
}
