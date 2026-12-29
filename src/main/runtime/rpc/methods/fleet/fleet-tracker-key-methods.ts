// Forca fork: runtime methods for a project's task key prefix, like FOR in FOR-12
// (fleet/plans/task-keys-features.md, phase 1).
import { defineMethod, notShared } from '../../core'
import { noteFleetTasksChanged } from '../../../../fleet/trackers/task-change-notify'
import { FleetTrackerLocalPrefixParams } from '../../../../../shared/rpc-contract/fleet/fleet-trackers-params'
import { TrackerUserError } from '../../../../fleet/trackers/tracker-adapter'
import { setLocalPrefix } from '../../../../fleet/trackers/local/local-task-keys'

export const FLEET_TRACKER_KEY_METHODS = [
  defineMethod({
    name: 'fleetTrackers.setLocalPrefix',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('settings-write'),
    params: FleetTrackerLocalPrefixParams,
    handler: async (params, context) => {
      const repos = context.runtime.parts.catalog.listRepos()
      const repo = repos.find((candidate) => candidate.id === params.repoId)
      if (!repo) {
        throw new TrackerUserError('That project is not in Orca on this host.')
      }
      return noteFleetTasksChanged(await setLocalPrefix(repo, repos, params.prefix))
    }
  })
]
