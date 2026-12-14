// Forca fork: goal, blocked and waits-on editors on a Local task (fleet/plans/task-projects.md).
import { useEffect, useState } from 'react'
import { CheckCircle2, Circle, CircleHelp, Pencil, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { cn } from '@/lib/class-names'
import {
  fleetTaskUri,
  type FleetTask,
  type FleetTaskRef,
  type FleetTaskSummary,
  type TaskPatch,
  type WaitsOnTask
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetGoal } from '../../../../../shared/fleet/trackers/goal-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { NONE } from './FleetTaskFieldEditors'
import { forgetFleetGoals, goalDot, useFleetGoals } from './use-fleet-goals'

const NEW_GOAL = '__new_goal__'

/** Goal, blocked and waits-on for a task whose tracker keeps them; nothing otherwise. */
export function FleetTaskPlanningRow({
  client,
  task,
  busy,
  onSave
}: {
  client: FleetTrackersClient
  task: FleetTask
  busy: boolean
  onSave: (patch: TaskPatch) => void
}): React.JSX.Element | null {
  const goals = useFleetGoals(client)
  const planning = task.planning
  if (!planning) {
    return null
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <GoalSelect
          client={client}
          goals={goals}
          value={planning.goalId}
          disabled={busy}
          onChange={(goalId) => onSave({ goalId })}
        />
        <BlockedEditor
          reason={planning.blockedReason}
          disabled={busy}
          onChange={(blockedReason) => onSave({ blockedReason })}
        />
      </div>
      <WaitsOnEditor
        client={client}
        task={task}
        waitsOn={planning.waitsOn}
        disabled={busy}
        onChange={(waitsOn) => onSave({ waitsOn })}
      />
    </div>
  )
}

export function GoalSelect({
  client,
  goals,
  value,
  disabled,
  onChange
}: {
  client: FleetTrackersClient
  goals: FleetGoal[]
  value: string | null
  disabled?: boolean
  onChange: (goalId: string | null) => void
}): React.JSX.Element {
  const [naming, setNaming] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const known = goals.find((goal) => goal.id === value)
  // Done goals stay pickable only for the task that already has one.
  const offered = goals.filter((goal) => !goal.done || goal.id === value)

  const create = (): void => {
    const name = naming?.trim()
    if (!name) {
      setNaming(null)
      return
    }
    setError(null)
    client
      .saveGoal({ name })
      .then((goal) => {
        forgetFleetGoals()
        setNaming(null)
        onChange(goal.id)
      })
      .catch((caught) => setError(errorText(caught)))
  }

  if (naming !== null) {
    return (
      <span className="flex items-center gap-1">
        <Input
          autoFocus
          aria-label="New goal name"
          placeholder="New goal name"
          className="h-8 w-48"
          value={naming}
          onChange={(event) => setNaming(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              event.stopPropagation()
              create()
            } else if (event.key === 'Escape') {
              event.stopPropagation()
              setNaming(null)
            }
          }}
          onBlur={create}
        />
        {error ? <span className="text-xs text-destructive">{error}</span> : null}
      </span>
    )
  }
  return (
    <Select
      value={value ?? NONE}
      disabled={disabled}
      onValueChange={(next) =>
        next === NEW_GOAL ? setNaming('') : onChange(next === NONE ? null : next)
      }
    >
      <SelectTrigger size="sm" className="w-48" aria-label="Goal">
        <SelectValue placeholder="Goal" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>No goal</SelectItem>
        {value && !known ? <SelectItem value={value}>Unknown goal</SelectItem> : null}
        {offered.map((goal) => (
          <SelectItem key={goal.id} value={goal.id}>
            <span className={cn('size-2 rounded-full', goalDot(goal))} />
            {goal.name}
          </SelectItem>
        ))}
        <SelectSeparator />
        <SelectItem value={NEW_GOAL}>New goal…</SelectItem>
      </SelectContent>
    </Select>
  )
}

function BlockedEditor({
  reason,
  disabled,
  onChange
}: {
  reason: string | null
  disabled?: boolean
  onChange: (reason: string | null) => void
}): React.JSX.Element {
  const [draft, setDraft] = useState<string | null>(null)

  const save = (): void => {
    if (draft === null) {
      return
    }
    // Blocked always carries some reason, so the overview can show one.
    onChange(draft.trim() || 'Blocked')
    setDraft(null)
  }

  if (draft !== null) {
    return (
      <Input
        autoFocus
        aria-label="Why is it blocked?"
        placeholder="Why is it blocked?"
        className="h-8 w-72"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            event.stopPropagation()
            save()
          } else if (event.key === 'Escape') {
            event.stopPropagation()
            setDraft(null)
          }
        }}
        onBlur={save}
      />
    )
  }
  if (reason === null) {
    return (
      <Button variant="outline" size="sm" disabled={disabled} onClick={() => setDraft('')}>
        Mark blocked
      </Button>
    )
  }
  return (
    <span className="flex min-w-0 items-center gap-1">
      <Badge variant="destructive">Blocked</Badge>
      <span className="max-w-72 truncate text-xs text-foreground" title={reason}>
        {reason}
      </span>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Edit blocked reason"
        disabled={disabled}
        onClick={() => setDraft(reason)}
      >
        <Pencil />
      </Button>
      <Button variant="ghost" size="xs" disabled={disabled} onClick={() => onChange(null)}>
        Unblock
      </Button>
    </span>
  )
}

function WaitIcon({ wait }: { wait: WaitsOnTask }): React.JSX.Element {
  if (wait.done === true) {
    return <CheckCircle2 className="size-3.5 text-status-success" aria-label="Done" />
  }
  if (wait.done === null) {
    return <CircleHelp className="size-3.5 text-muted-foreground" aria-label="Unknown" />
  }
  return <Circle className="size-3.5 text-status-warning" aria-label="Not done" />
}

const sameRef = (a: FleetTaskRef, b: FleetTaskRef) => fleetTaskUri(a) === fleetTaskUri(b)

function WaitsOnEditor({
  client,
  task,
  waitsOn,
  disabled,
  onChange
}: {
  client: FleetTrackersClient
  task: FleetTask
  waitsOn: WaitsOnTask[]
  disabled?: boolean
  onChange: (waitsOn: FleetTaskRef[]) => void
}): React.JSX.Element {
  const [query, setQuery] = useState('')
  const hits = useLocalTaskSearch(client, query)
  const refs = waitsOn.map((wait) => wait.ref)
  const open = waitsOn.filter((wait) => wait.done !== true).length
  const offered = hits.filter(
    (hit) => !sameRef(hit.ref, task.ref) && !refs.some((ref) => sameRef(ref, hit.ref))
  )

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-muted-foreground">Waits on</span>
        {waitsOn.map((wait) => (
          <span
            key={fleetTaskUri(wait.ref)}
            className="flex max-w-72 items-center gap-1 rounded-md border border-border/60 px-1.5 py-0.5 text-xs"
          >
            <WaitIcon wait={wait} />
            <span className="font-mono text-muted-foreground">{wait.key ?? wait.ref.id}</span>
            <span className="truncate">{wait.title ?? 'Unknown task'}</span>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`Stop waiting on ${wait.key ?? wait.ref.id}`}
              disabled={disabled}
              onClick={() => onChange(refs.filter((ref) => !sameRef(ref, wait.ref)))}
            >
              <X />
            </Button>
          </span>
        ))}
        <span className="relative">
          <Input
            aria-label="Add a task it waits on"
            placeholder={waitsOn.length ? 'Add…' : 'Nothing. Search a task…'}
            className="h-7 w-56"
            value={query}
            disabled={disabled}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.stopPropagation()
                setQuery('')
              }
            }}
          />
          {query.trim().length >= 2 && offered.length > 0 ? (
            <span className="scrollbar-sleek absolute left-0 top-8 z-20 flex max-h-60 w-80 flex-col overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-md">
              {offered.map((hit) => (
                <button
                  key={fleetTaskUri(hit.ref)}
                  type="button"
                  className="flex items-center gap-2 rounded px-2 py-1 text-left text-xs hover:bg-accent"
                  onClick={() => {
                    setQuery('')
                    onChange([...refs, hit.ref])
                  }}
                >
                  <span className="font-mono text-muted-foreground">{hit.key}</span>
                  <span className="min-w-0 flex-1 truncate">{hit.title}</span>
                  <span className="text-muted-foreground">{hit.status?.label}</span>
                </button>
              ))}
            </span>
          ) : null}
        </span>
      </div>
      {open > 0 ? (
        <p className="text-xs text-muted-foreground">
          Blocked until {open === 1 ? 'that task is' : `these ${open} tasks are`} done.
        </p>
      ) : null}
    </div>
  )
}

/** Local tasks in every project whose text matches, for the waits-on picker. */
function useLocalTaskSearch(client: FleetTrackersClient, query: string): FleetTaskSummary[] {
  const [hits, setHits] = useState<FleetTaskSummary[]>([])
  const text = query.trim()
  useEffect(() => {
    if (text.length < 2) {
      setHits([])
      return
    }
    let live = true
    const timer = setTimeout(() => {
      client
        .sources('local')
        .then((sources) =>
          Promise.all(
            sources.slice(0, 20).map((source) =>
              client
                .search('local', { sourceId: source.id, text, limit: 8 })
                .then((page) => page.tasks)
                .catch(() => [])
            )
          )
        )
        .then((pages) => live && setHits(pages.flat().slice(0, 20)))
        .catch(() => live && setHits([]))
    }, 250)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [client, text])
  return hits
}
