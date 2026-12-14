// Forca fork: turns automatic task moves on or off (fleet/plans/task-projects.md, phase 2).
import { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { isAutoStatusEnabled, setAutoStatusEnabled } from '../work/fleet-auto-status-memory'

export function AutoStatusRow(): React.JSX.Element {
  const [enabled, setEnabled] = useState(isAutoStatusEnabled)
  return (
    <div data-settings-row="" className="flex items-center gap-3 py-4">
      <div className="min-w-0 flex-1">
        <p className="text-sm text-foreground">Move linked tasks as work moves</p>
        <p className="text-xs text-muted-foreground">
          Starting a workspace moves its task to In progress, an open pull request to In review, and
          a merge or archive to Done. Tasks only move forward, and each move can be undone.
        </p>
      </div>
      <Switch
        checked={enabled}
        aria-label="Move linked tasks as work moves"
        onCheckedChange={(next) => {
          setAutoStatusEnabled(next)
          setEnabled(next)
        }}
      />
    </div>
  )
}
