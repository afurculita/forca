// Forca fork: a decision under Needs you, with Answer, which opens the answer box under it
// (fleet/plans/work-in-forca.md, phase C).
import { useState } from 'react'
import type React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type {
  FleetTask,
  FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText, type FleetTrackersClient } from '../fleet-trackers-client'
import { DecisionAnswerBox } from '../task-page/DecisionAnswerBox'
import { SidebarTaskRow } from './SidebarTaskRow'

export function SidebarDecisionRow({
  client,
  task
}: {
  client: FleetTrackersClient
  task: FleetTaskSummary
}): React.JSX.Element {
  const t = useTranslate()
  const [full, setFull] = useState<FleetTask | null>(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const toggle = (): void => {
    if (open) {
      setOpen(false)
      return
    }
    setOpen(true)
    setError(null)
    // The list holds no descriptions; the options are in the full task.
    client.get(task.ref).then(setFull, (caught: unknown) => setError(errorText(caught)))
  }
  return (
    <div data-forca-sidebar-decision={task.key}>
      <div className="flex min-w-0 items-center">
        <div className="min-w-0 flex-1">
          <SidebarTaskRow task={task} badge />
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={toggle}
          className="me-1 h-5 shrink-0 rounded px-1.5 text-[11px] text-muted-foreground/80 hover:bg-accent hover:text-foreground aria-expanded:bg-accent aria-expanded:text-foreground"
        >
          {open ? t('fleet.decision.close', 'Close') : t('fleet.decision.answer', 'Answer')}
        </button>
      </div>
      {open ? (
        <div className="px-1.5 pb-1">
          {error ? (
            <p className="text-[11px] text-destructive">{error}</p>
          ) : full ? (
            <DecisionAnswerBox
              client={client}
              task={full}
              compact
              onAnswered={() => setOpen(false)}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
