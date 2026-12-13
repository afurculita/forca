import { useState } from 'react'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  customAdapterId,
  type CustomTrackerConfig,
  type TrackerStatus
} from '../../../../../shared/fleet/trackers/tracker-types'
import {
  errorText,
  type FleetTrackersClient,
  type FleetTrackersHostConfig
} from '../fleet-trackers-client'
import { CustomTrackerForm } from './CustomTrackerForm'
import { TrackerRow } from './TrackerRow'

export function CustomTrackersRow({
  client,
  config,
  statuses,
  disabled,
  onChanged
}: {
  client: FleetTrackersClient
  config: FleetTrackersHostConfig | null
  statuses: TrackerStatus[]
  disabled: boolean
  onChanged: () => Promise<void>
}): React.JSX.Element {
  // null: closed; 'new': adding; otherwise the tracker being edited.
  const [editing, setEditing] = useState<CustomTrackerConfig | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const remove = async (id: string): Promise<void> => {
    setError(null)
    try {
      await client.removeCustom(id)
      await onChanged()
    } catch (caught) {
      setError(errorText(caught))
    }
  }

  return (
    <TrackerRow
      title="Custom"
      description="Hook up any tool with your own script. Forca sends it a JSON request and reads a JSON answer. See examples/fleet-tracker in the Forca repo."
    >
      {(config?.custom ?? []).map((custom) => {
        const status = statuses.find((entry) => entry.id === customAdapterId(custom.id))
        return (
          <div key={custom.id} className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-foreground">{custom.name}</p>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {[custom.command, ...custom.args].join(' ')}
              </p>
              {status?.error ? (
                <p className="flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span className="truncate">{status.error}</span>
                </p>
              ) : status?.connected ? (
                <p className="flex items-center gap-1 text-xs text-status-success">
                  <CheckCircle2 className="size-3.5 shrink-0" />
                  Works: {status.capabilities.join(', ')}
                </p>
              ) : null}
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => setEditing(custom)}
            >
              Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => void remove(custom.id)}
            >
              Remove
            </Button>
          </div>
        )
      })}
      {editing ? (
        <CustomTrackerForm
          initial={editing === 'new' ? null : editing}
          onCancel={() => setEditing(null)}
          onSave={async (value) => {
            await client.saveCustom(value)
            setEditing(null)
            await onChanged()
          }}
        />
      ) : (
        <Button
          variant="outline"
          size="sm"
          disabled={disabled || !config}
          onClick={() => setEditing('new')}
        >
          Add a custom tracker
        </Button>
      )}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </TrackerRow>
  )
}
