// Forca fork: a task's kind (phase, follow-up, decision, verify), kept as a label
// (fleet/plans/work-tracking.md, phase B).
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import {
  WORK_KINDS,
  WORK_KIND_LABEL,
  workKind
} from '../../../../../shared/fleet/trackers/work-kinds'
import { NONE } from './FleetTaskFieldEditors'

export function KindSelect({
  labels,
  disabled,
  onChange
}: {
  labels: string[]
  disabled?: boolean
  onChange: (labels: string[]) => void
}): React.JSX.Element {
  const kind = workKind({ labels })
  return (
    <Select
      value={kind ?? NONE}
      disabled={disabled}
      onValueChange={(value) => {
        const kept = labels.filter((label) => !WORK_KINDS.some((k) => k === label.toLowerCase()))
        const next = WORK_KINDS.find((k) => k === value)
        onChange(next ? [...kept, next] : kept)
      }}
    >
      <SelectTrigger size="sm" className="w-36" aria-label="Kind">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>Plain task</SelectItem>
        {WORK_KINDS.map((k) => (
          <SelectItem key={k} value={k}>
            {WORK_KIND_LABEL[k]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
