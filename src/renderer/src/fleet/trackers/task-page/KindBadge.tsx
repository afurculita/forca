// Forca fork: a small badge for a task's kind (fleet/plans/work-tracking.md, phase B).
import { Badge } from '@/components/ui/badge'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import {
  WORK_KIND_LABEL,
  workKind,
  type WorkKind
} from '../../../../../shared/fleet/trackers/work-kinds'

const KIND_VARIANT: Record<WorkKind, 'warning' | 'secondary' | 'outline'> = {
  decision: 'warning',
  verify: 'outline',
  phase: 'secondary',
  'follow-up': 'outline'
}

export function KindBadge({
  task
}: {
  task: Pick<FleetTaskSummary, 'labels'>
}): React.JSX.Element | null {
  const kind = workKind(task)
  return kind ? <Badge variant={KIND_VARIANT[kind]}>{WORK_KIND_LABEL[kind]}</Badge> : null
}
