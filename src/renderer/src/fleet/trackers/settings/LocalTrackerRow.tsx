import { useEffect, useState } from 'react'
import {
  DEFAULT_LOCAL_TASK_FOLDER,
  type TrackerSource
} from '../../../../../shared/fleet/trackers/tracker-types'
import {
  errorText,
  type FleetTrackersClient,
  type FleetTrackersHostConfig
} from '../fleet-trackers-client'
import { TrackerRow } from './TrackerRow'
import { LocalProjectStore } from './LocalProjectStore'

export function LocalTrackerRow({
  client,
  config,
  disabled,
  canBrowse,
  onChanged
}: {
  client: FleetTrackersClient
  config: FleetTrackersHostConfig | null
  disabled: boolean
  /** Only a local host can use this Mac's folder picker. */
  canBrowse: boolean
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

  return (
    <TrackerRow
      title="Local"
      description="Tasks Forca keeps itself, per project. By default they are Markdown files in the project's .orca/tasks folder, so git tracks them and agents can edit them. Pick another folder, or the app data folder to keep them out of the repo. A path is relative to the project folder unless it starts with / or ~. Changing the place moves the project's tasks along. The letters next to a project start its task keys, like FOR-12; old keys keep working when you change them."
    >
      {projects.length === 0 ? (
        <p className="text-xs text-muted-foreground">No projects on this host yet.</p>
      ) : (
        <div className="space-y-2">
          {projects.map((project) => (
            <LocalProjectStore
              key={project.id}
              client={client}
              project={project}
              kind={config?.localStores[project.id] ?? 'app'}
              folder={config?.localFolders[project.id] ?? DEFAULT_LOCAL_TASK_FOLDER}
              keys={config?.localKeys?.[project.id]}
              repoAllowed={config?.repoStoreAllowed[project.id] ?? false}
              canBrowse={canBrowse}
              disabled={disabled}
              onChanged={onChanged}
            />
          ))}
        </div>
      )}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </TrackerRow>
  )
}
