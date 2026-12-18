// Forca fork: rename a goal, change its color, target date and description, mark it done or delete it.
import { useState } from 'react'
import { Check, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { cn } from '@/lib/class-names'
import {
  GOAL_COLORS,
  isFeature,
  type FleetGoal,
  type FleetGoalInput
} from '../../../../../shared/fleet/trackers/goal-types'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { forgetFleetGoals, GOAL_DOT, goalDot, useFleetGoals } from '../task-page/use-fleet-goals'
import { GoalPlaceEditor } from './GoalPlaceEditor'
import { NONE } from '../task-page/FleetTaskFieldEditors'
import { notifyFleetTasksChanged } from '../work/fleet-task-change-events'

export function GoalEditor({
  client,
  goal,
  tasks,
  onDeleted
}: {
  client: FleetTrackersClient
  goal: FleetGoal
  /** The goal's tasks; deleting the goal clears it from each of them. */
  tasks: readonly FleetTaskSummary[]
  onDeleted: () => void
}): React.JSX.Element {
  const noun = isFeature(goal) ? 'feature' : 'plan'
  const Noun = isFeature(goal) ? 'Feature' : 'Plan'
  const [editingName, setEditingName] = useState<string | null>(null)
  const [editingDescription, setEditingDescription] = useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const goals = useFleetGoals(client)

  const save = async (patch: Omit<FleetGoalInput, 'id'>): Promise<boolean> => {
    setBusy(true)
    setError(null)
    let ok = false
    try {
      await client.saveGoal({ id: goal.id, ...patch })
      forgetFleetGoals()
      ok = true
    } catch (caught) {
      setError(errorText(caught))
    }
    // No finally: the React compiler cannot compile try/finally.
    setBusy(false)
    return ok
  }

  const saveName = async (): Promise<void> => {
    const name = editingName?.trim()
    if (name && name !== goal.name && !(await save({ name }))) {
      return
    }
    setEditingName(null)
  }

  const remove = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      // Tasks keep everything else; they just no longer point at a goal that is gone.
      for (const task of tasks) {
        await client.update(task.ref, { goalId: null })
      }
      await client.removeGoal(goal.id)
      forgetFleetGoals()
      notifyFleetTasksChanged()
      onDeleted()
    } catch (caught) {
      setError(errorText(caught))
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2">
      {editingName !== null ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void saveName()
          }}
        >
          <Input
            autoFocus
            variant="heading"
            value={editingName}
            aria-label={`${Noun} name`}
            disabled={busy}
            onChange={(event) => setEditingName(event.target.value)}
            onBlur={() => void saveName()}
            onKeyDown={(event) => event.key === 'Escape' && setEditingName(null)}
          />
        </form>
      ) : (
        <div className="group flex items-center gap-2">
          <span className={cn('size-3 shrink-0 rounded-full', goalDot(goal))} />
          <h2 className="truncate text-lg font-semibold text-foreground">{goal.name}</h2>
          {goal.done ? <span className="text-xs text-muted-foreground">Done</span> : null}
          <span className="can-hover:opacity-0 can-hover:group-hover:opacity-100">
            <Button
              variant="ghost"
              size="xs"
              aria-label={`Rename ${noun}`}
              onClick={() => setEditingName(goal.name)}
            >
              <Pencil />
            </Button>
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <GoalPlaceEditor
          goal={goal}
          goals={goals}
          busy={busy}
          onSave={(patch) => void save(patch)}
        />
        <Select
          value={goal.color ?? NONE}
          disabled={busy}
          onValueChange={(value) =>
            void save({ color: GOAL_COLORS.find((color) => color === value) ?? null })
          }
        >
          <SelectTrigger size="sm" className="w-32" aria-label={`${Noun} color`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>
              <span className={cn('size-2 rounded-full', goalDot(undefined))} />
              Default
            </SelectItem>
            {GOAL_COLORS.map((color) => (
              <SelectItem key={color} value={color}>
                <span className={cn('size-2 rounded-full', GOAL_DOT[color])} />
                <span className="capitalize">{color}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={goal.targetDate ?? ''}
          disabled={busy}
          aria-label="Target date"
          className="h-8 w-40"
          onChange={(event) => void save({ targetDate: event.target.value || null })}
        />
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => void save({ done: !goal.done })}
        >
          {goal.done ? <RotateCcw /> : <Check />}
          {goal.done ? `Reopen ${noun}` : `Mark ${noun} done`}
        </Button>
        {confirmingDelete ? (
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            {isFeature(goal)
              ? 'Delete this feature? Its tasks and plans stay, without a feature.'
              : 'Delete this plan? Its tasks stay, without a plan.'}
            <Button variant="destructive" size="sm" disabled={busy} onClick={() => void remove()}>
              Delete
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)}>
              Cancel
            </Button>
          </span>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setConfirmingDelete(true)}>
            <Trash2 />
            Delete
          </Button>
        )}
      </div>

      {editingDescription !== null ? (
        <div className="space-y-2">
          <Textarea
            autoFocus
            value={editingDescription}
            rows={4}
            aria-label={`${Noun} description`}
            onChange={(event) => setEditingDescription(event.target.value)}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={busy}
              onClick={() =>
                void save({ description: editingDescription }).then(
                  (ok) => ok && setEditingDescription(null)
                )
              }
            >
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditingDescription(null)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="group flex max-w-2xl items-start gap-2">
          <p
            className={cn(
              'min-w-0 flex-1 whitespace-pre-wrap text-sm',
              goal.description.trim() ? 'text-foreground' : 'text-muted-foreground'
            )}
          >
            {goal.description.trim() || 'No description.'}
          </p>
          <span className="can-hover:opacity-0 can-hover:group-hover:opacity-100">
            <Button
              variant="ghost"
              size="xs"
              aria-label={`Edit ${noun} description`}
              onClick={() => setEditingDescription(goal.description)}
            >
              <Pencil />
              Edit
            </Button>
          </span>
        </div>
      )}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  )
}
