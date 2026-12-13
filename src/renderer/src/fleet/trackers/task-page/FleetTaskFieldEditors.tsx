import { useState } from 'react'
import { X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import type { TaskPerson, TaskStatus } from '../../../../../shared/fleet/trackers/tracker-types'

// Radix Select cannot hold an empty value, so "nobody" and "none" use this marker.
export const NONE = '__none__'

export function StatusSelect({
  value,
  statuses,
  disabled,
  onChange
}: {
  value: string | null
  statuses: TaskStatus[]
  disabled?: boolean
  onChange: (statusId: string) => void
}): React.JSX.Element | null {
  if (statuses.length === 0) {
    return null
  }
  return (
    <Select value={value ?? ''} disabled={disabled} onValueChange={onChange}>
      <SelectTrigger size="sm" className="w-44" aria-label="Status">
        <SelectValue placeholder="Status" />
      </SelectTrigger>
      <SelectContent>
        {statuses.map((status) => (
          <SelectItem key={status.id} value={status.id}>
            {status.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Picks a person; `allowNew` lets Local tasks take any name, since they have no user list. */
export function AssigneeSelect({
  value,
  people,
  allowNew,
  disabled,
  onChange
}: {
  value: string | null
  people: TaskPerson[]
  allowNew: boolean
  disabled?: boolean
  onChange: (assigneeId: string | null) => void
}): React.JSX.Element {
  const [typing, setTyping] = useState(false)
  const [name, setName] = useState('')
  const known = value === null || people.some((person) => person.id === value)
  const options = known || !value ? people : [...people, { id: value, name: value }]
  if (typing) {
    // No <form>: this sits inside the create dialog's form, and Enter must not submit it.
    const commit = (): void => {
      if (name.trim()) {
        onChange(name.trim())
      }
      setTyping(false)
      setName('')
    }
    return (
      <Input
        autoFocus
        value={name}
        placeholder="Name"
        className="h-8 w-36"
        aria-label="New assignee"
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            event.stopPropagation()
            commit()
          } else if (event.key === 'Escape') {
            event.stopPropagation()
            setTyping(false)
          }
        }}
        onBlur={commit}
      />
    )
  }
  return (
    <Select
      value={value ?? NONE}
      disabled={disabled}
      onValueChange={(next) => {
        if (next === '__new__') {
          setTyping(true)
          return
        }
        onChange(next === NONE ? null : next)
      }}
    >
      <SelectTrigger size="sm" className="w-44" aria-label="Assignee">
        <SelectValue placeholder="Assignee" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>Nobody</SelectItem>
        {options.map((person) => (
          <SelectItem key={person.id} value={person.id}>
            {person.name}
          </SelectItem>
        ))}
        {allowNew ? <SelectItem value="__new__">Someone else…</SelectItem> : null}
      </SelectContent>
    </Select>
  )
}

export function PrioritySelect({
  value,
  priorities,
  disabled,
  onChange
}: {
  value: string | null
  priorities: string[]
  disabled?: boolean
  onChange: (priority: string | null) => void
}): React.JSX.Element | null {
  if (priorities.length === 0) {
    return null
  }
  return (
    <Select
      value={value ?? NONE}
      disabled={disabled}
      onValueChange={(next) => onChange(next === NONE ? null : next)}
    >
      <SelectTrigger size="sm" className="w-36" aria-label="Priority">
        <SelectValue placeholder="Priority" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>No priority</SelectItem>
        {priorities.map((priority) => (
          <SelectItem key={priority} value={priority}>
            {priority}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function DueInput({
  value,
  disabled,
  onChange
}: {
  value: string | null
  disabled?: boolean
  onChange: (due: string | null) => void
}): React.JSX.Element {
  return (
    <Input
      type="date"
      value={value ?? ''}
      disabled={disabled}
      aria-label="Due date"
      className="h-8 w-40"
      onChange={(event) => onChange(event.target.value || null)}
    />
  )
}

export function LabelsEditor({
  value,
  suggestions,
  disabled,
  onChange
}: {
  value: string[]
  suggestions: string[]
  disabled?: boolean
  onChange: (labels: string[]) => void
}): React.JSX.Element {
  const [draft, setDraft] = useState('')
  const listId = 'fleet-task-label-suggestions'
  const add = (): void => {
    const label = draft.trim()
    if (label && !value.includes(label)) {
      onChange([...value, label])
    }
    setDraft('')
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {value.map((label) => (
        <Badge key={label} variant="outline">
          {label}
          <button
            type="button"
            disabled={disabled}
            aria-label={`Remove label ${label}`}
            className="text-muted-foreground hover:text-foreground"
            onClick={() => onChange(value.filter((entry) => entry !== label))}
          >
            <X className="size-3" />
          </button>
        </Badge>
      ))}
      <Input
        value={draft}
        disabled={disabled}
        list={listId}
        placeholder="Add label"
        aria-label="Add label"
        className="h-7 w-32"
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            event.stopPropagation()
            add()
          }
        }}
        onBlur={add}
      />
      <datalist id={listId}>
        {suggestions
          .filter((label) => !value.includes(label))
          .map((label) => (
            <option key={label} value={label} />
          ))}
      </datalist>
    </div>
  )
}
