// Forca fork (FOR-546): "+ Feature" and "+ Plan" on the Roadmap: name it, Enter saves it in the
// workspace's project.
import { useState } from 'react'
import type React from 'react'
import { Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useTranslate } from '@/i18n/use-translate'
import type { GoalKind } from '../../../../../../../shared/fleet/trackers/goal-types'
import { errorText, type FleetTrackersClient } from '../../../fleet-trackers-client'
import { forgetFleetGoals } from '../../../task-page/use-fleet-goals'
import { notifyFleetTasksChanged } from '../../../work/fleet-task-change-events'

export function NewGoalButton({
  client,
  projectId,
  kind,
  onCreated
}: {
  client: FleetTrackersClient
  projectId: string
  kind: GoalKind
  onCreated: (goalId: string) => void
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const feature = kind === 'feature'

  const create = async (): Promise<void> => {
    const trimmed = name.trim()
    if (!trimmed || busy) {
      return
    }
    setBusy(true)
    setError(null)
    try {
      const goal = await client.saveGoal({ name: trimmed, projectId, kind })
      forgetFleetGoals()
      notifyFleetTasksChanged()
      setName('')
      setOpen(false)
      onCreated(goal.id)
    } catch (caught) {
      setError(errorText(caught))
    }
    setBusy(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant={feature ? 'ghost' : 'outline'} size="xs">
          <Plus />
          {feature
            ? t('fleet.tasksTab.roadmap.newFeature', 'Feature')
            : t('fleet.tasksTab.roadmap.newPlan', 'Plan')}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-2">
        <form
          className="flex items-center gap-1.5"
          onSubmit={(event) => {
            event.preventDefault()
            void create()
          }}
        >
          <Input
            autoFocus
            value={name}
            disabled={busy}
            aria-invalid={error ? true : undefined}
            placeholder={
              feature
                ? t('fleet.tasksTab.roadmap.featureName', 'Feature name')
                : t('fleet.tasksTab.roadmap.planName', 'Plan name')
            }
            className="h-7 text-xs"
            onChange={(event) => setName(event.target.value)}
          />
          <Button type="submit" size="xs" disabled={busy || !name.trim()}>
            {busy ? <Loader2 className="animate-spin" /> : null}
            {t('fleet.tasksTab.roadmap.add', 'Add')}
          </Button>
        </form>
        {error ? <p className="mt-1.5 text-xs text-destructive">{error}</p> : null}
      </PopoverContent>
    </Popover>
  )
}
