// Forca fork: goal, kind, blocked, waits-on and came-from editors on a Local task
// (fleet/plans/task-projects.md, fleet/plans/work-tracking.md).
import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { cn } from '@/lib/class-names'
import type { FleetTask, TaskPatch } from '../../../../../shared/fleet/trackers/tracker-types'
import {
  goalsOfProject,
  groupByFeature,
  type FleetGoal
} from '../../../../../shared/fleet/trackers/goal-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { NONE } from './FleetTaskFieldEditors'
import { CameFromEditor, WaitsOnEditor } from './FleetTaskLinks'
import { KindSelect } from './KindSelect'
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
          projectId={task.ref.sourceId}
          value={planning.goalId}
          disabled={busy}
          onChange={(goalId) => onSave({ goalId })}
        />
        <BlockedEditor
          reason={planning.blockedReason}
          disabled={busy}
          onChange={(blockedReason) => onSave({ blockedReason })}
        />
        <KindSelect
          labels={task.labels}
          disabled={busy}
          onChange={(labels) => onSave({ labels })}
        />
      </div>
      <WaitsOnEditor
        client={client}
        task={task}
        waitsOn={planning.waitsOn}
        disabled={busy}
        onChange={(waitsOn) => onSave({ waitsOn })}
      />
      <CameFromEditor
        client={client}
        task={task}
        cameFrom={planning.cameFrom}
        disabled={busy}
        onChange={(cameFrom) => onSave({ cameFrom })}
      />
    </div>
  )
}

export function GoalSelect({
  client,
  goals,
  projectId,
  value,
  disabled,
  onChange
}: {
  client: FleetTrackersClient
  goals: FleetGoal[]
  /** The task's project: it is offered that project's goals and those for every project. */
  projectId: string
  value: string | null
  disabled?: boolean
  onChange: (goalId: string | null) => void
}): React.JSX.Element {
  const [naming, setNaming] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const known = goals.find((goal) => goal.id === value)
  // Done goals stay pickable only for the task that already has one.
  const offered = goalsOfProject(goals, projectId).filter((goal) => !goal.done || goal.id === value)
  // Plans sit under the feature they build; a task may also belong to a feature itself.
  const groups = groupByFeature(offered)

  const create = (): void => {
    const name = naming?.trim()
    if (!name) {
      setNaming(null)
      return
    }
    setError(null)
    client
      .saveGoal({ name, projectId })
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
        {groups.map(({ feature, plans }) => (
          <SelectGroup key={feature?.id ?? 'no-feature'}>
            {feature ? (
              <SelectItem value={feature.id}>
                <span className={cn('size-2 rounded-full', goalDot(feature))} />
                <span className="font-medium">{feature.name}</span>
              </SelectItem>
            ) : null}
            {plans.map((goal) => (
              <SelectItem key={goal.id} value={goal.id}>
                {feature ? <span className="w-2" /> : null}
                <span className={cn('size-2 rounded-full', goalDot(goal))} />
                {goal.name}
              </SelectItem>
            ))}
          </SelectGroup>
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
