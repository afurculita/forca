import { useEffect, useState } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import type {
  LocalStoreKind,
  TrackerSource
} from '../../../../../shared/fleet/trackers/tracker-types'
import {
  errorText,
  type FleetTrackersClient,
  type FleetTrackersHostConfig
} from '../fleet-trackers-client'
import { TrackerRow } from './TrackerRow'

export function LocalTrackerRow({
  client,
  config,
  disabled,
  onChanged
}: {
  client: FleetTrackersClient
  config: FleetTrackersHostConfig | null
  disabled: boolean
  onChanged: () => Promise<void>
}): React.JSX.Element {
  const [projects, setProjects] = useState<TrackerSource[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!config) {
      return
    }
    let live = true
    client
      .sources('local')
      .then((sources) => live && setProjects(sources))
      .catch((caught) => live && setError(errorText(caught)))
    return () => {
      live = false
    }
  }, [client, config])

  const change = async (repoId: string, kind: LocalStoreKind): Promise<void> => {
    setError(null)
    try {
      await client.setLocalStore(repoId, kind)
      await onChanged()
    } catch (caught) {
      setError(errorText(caught))
    }
  }

  return (
    <TrackerRow
      title="Local"
      description="Tasks Forca keeps itself, per project. Keep them in the app data folder, or as Markdown files in the repo's .orca/tasks folder so git tracks them and agents can edit them."
    >
      {projects.length === 0 ? (
        <p className="text-xs text-muted-foreground">No projects on this host yet.</p>
      ) : (
        <div className="space-y-1.5">
          {projects.map((project) => {
            const kind = config?.localStores[project.id] ?? 'app'
            const repoAllowed = config?.repoStoreAllowed[project.id] ?? false
            return (
              <div key={project.id} className="flex items-center gap-3">
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                  {project.label}
                </span>
                <Select
                  value={kind}
                  disabled={disabled}
                  onValueChange={(value) =>
                    void change(project.id, value === 'repo' ? 'repo' : 'app')
                  }
                >
                  <SelectTrigger size="sm" className="w-60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="app">App data folder</SelectItem>
                    <SelectItem value="repo" disabled={!repoAllowed}>
                      In the repo (.orca/tasks)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )
          })}
        </div>
      )}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </TrackerRow>
  )
}
