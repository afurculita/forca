import type {
  FleetTask,
  TaskPatch,
  TrackerFields
} from '../../../../../shared/fleet/trackers/tracker-types'
import {
  AssigneeSelect,
  DueInput,
  LabelsEditor,
  PrioritySelect,
  StatusSelect
} from './FleetTaskFieldEditors'

/** Status, assignee, priority, due date and labels: pickers when editable, text otherwise. */
export function FleetTaskFieldsRow({
  task,
  fields,
  editable,
  allowNewPeople,
  busy,
  onSave
}: {
  task: FleetTask
  fields: TrackerFields
  editable: boolean
  allowNewPeople: boolean
  busy: boolean
  onSave: (patch: TaskPatch) => void
}): React.JSX.Element {
  if (!editable || fields.statuses.length === 0) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span>{task.status?.label ?? 'No status'}</span>
        <span>Assignee: {task.assignee?.name ?? 'nobody'}</span>
        {task.due ? <span>Due {task.due}</span> : null}
        {task.priority ? <span>Priority: {task.priority}</span> : null}
        {task.labels.length > 0 ? <span>Labels: {task.labels.join(', ')}</span> : null}
      </div>
    )
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <StatusSelect
          value={task.status?.id ?? null}
          statuses={fields.statuses}
          disabled={busy}
          onChange={(statusId) => onSave({ statusId })}
        />
        <AssigneeSelect
          value={task.assignee?.id ?? null}
          people={fields.people}
          allowNew={allowNewPeople}
          disabled={busy}
          onChange={(assigneeId) => onSave({ assigneeId })}
        />
        <PrioritySelect
          value={task.priority}
          priorities={fields.priorities}
          disabled={busy}
          onChange={(priority) => onSave({ priority })}
        />
        <DueInput value={task.due} disabled={busy} onChange={(due) => onSave({ due })} />
      </div>
      <LabelsEditor
        value={task.labels}
        suggestions={fields.labels}
        disabled={busy}
        onChange={(labels) => onSave({ labels })}
      />
    </div>
  )
}
