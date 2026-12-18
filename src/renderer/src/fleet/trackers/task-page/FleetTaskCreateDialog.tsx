import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import type {
  FleetTask,
  NewTask,
  TrackerAdapterId,
  TrackerFields
} from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import {
  AssigneeSelect,
  DueInput,
  LabelsEditor,
  PrioritySelect,
  StatusSelect
} from './FleetTaskFieldEditors'
import { GoalSelect } from './FleetTaskPlanning'
import { useFleetGoals } from './use-fleet-goals'

export function FleetTaskCreateDialog({
  open,
  onOpenChange,
  client,
  adapter,
  sourceId,
  sourceLabel,
  fields,
  planning,
  onCreated
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  client: FleetTrackersClient
  adapter: TrackerAdapterId
  sourceId: string
  sourceLabel: string
  fields: TrackerFields
  /** The tracker keeps goals, so the form offers one. */
  planning: boolean
  onCreated: (task: FleetTask) => void
}): React.JSX.Element {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [statusId, setStatusId] = useState<string | null>(null)
  const [assigneeId, setAssigneeId] = useState<string | null>(null)
  const [priority, setPriority] = useState<string | null>(null)
  const [due, setDue] = useState<string | null>(null)
  const [labels, setLabels] = useState<string[]>([])
  const [goalId, setGoalId] = useState<string | null>(null)
  const goals = useFleetGoals(client, planning && open)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reset = (): void => {
    setTitle('')
    setDescription('')
    setStatusId(null)
    setAssigneeId(null)
    setPriority(null)
    setDue(null)
    setLabels([])
    setGoalId(null)
    setError(null)
  }

  const submit = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    const task: NewTask = {
      sourceId,
      title: title.trim(),
      ...(description.trim() ? { descriptionMarkdown: description } : {}),
      ...(statusId ? { statusId } : {}),
      ...(assigneeId ? { assigneeId } : {}),
      ...(priority ? { priority } : {}),
      ...(due ? { due } : {}),
      ...(labels.length > 0 ? { labels } : {}),
      ...(planning && goalId ? { goalId } : {})
    }
    try {
      const created = await client.create(adapter, task)
      reset()
      onCreated(created)
    } catch (caught) {
      setError(errorText(caught))
    }
    // No finally: the React compiler cannot compile try/finally.
    setBusy(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New task</DialogTitle>
          <DialogDescription>In {sourceLabel}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          <Input
            autoFocus
            value={title}
            placeholder="Title"
            aria-label="Title"
            onChange={(event) => setTitle(event.target.value)}
          />
          <Textarea
            value={description}
            rows={6}
            placeholder="Description (Markdown)"
            aria-label="Description"
            onChange={(event) => setDescription(event.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <StatusSelect value={statusId} statuses={fields.statuses} onChange={setStatusId} />
            <AssigneeSelect
              value={assigneeId}
              people={fields.people}
              allowNew={adapter === 'local'}
              onChange={setAssigneeId}
            />
            <PrioritySelect
              value={priority}
              priorities={fields.priorities}
              onChange={setPriority}
            />
            <DueInput value={due} onChange={setDue} />
            {planning ? (
              <GoalSelect
                client={client}
                goals={goals}
                projectId={sourceId}
                value={goalId}
                onChange={setGoalId}
              />
            ) : null}
          </div>
          <LabelsEditor value={labels} suggestions={fields.labels} onChange={setLabels} />
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !title.trim()}>
              Create task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
