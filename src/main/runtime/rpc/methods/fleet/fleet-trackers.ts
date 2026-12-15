// Forca fork: runtime methods for the Asana, Local and Custom trackers (fleet/plans/task-trackers.md).
import { defineMethod, notShared, type RpcContext } from '../../core'
import { noteFleetTasksChanged } from '../../../../fleet/trackers/task-change-notify'
import { assertIntegrationCredentialCaller } from '../../callers/integration-credential-caller'
import {
  FleetTrackerAddCommentParams,
  FleetTrackerAdapterParams,
  FleetTrackerAsanaConnectParams,
  FleetTrackerCreateParams,
  FleetTrackerCustomConfigParams,
  FleetTrackerGoalIdParams,
  FleetTrackerSaveGoalParams,
  FleetTrackerScopeParams,
  FleetTrackerChatWorkParams,
  FleetTrackerWorkspaceIdsParams,
  FleetTrackerLocalStoreParams,
  FleetTrackerRemoveCustomParams,
  FleetTrackerSearchParams,
  FleetTrackerSourceParams,
  FleetTrackerTaskRefParams,
  FleetTrackerUpdateParams
} from '../../../../../shared/rpc-contract/fleet/fleet-trackers-params'
import {
  allTrackerStatuses,
  unsupported,
  trackerAdapter
} from '../../../../fleet/trackers/tracker-service'
import {
  readTrackersConfig,
  removeCustomTracker,
  saveCustomTracker,
  setLocalStoreKind
} from '../../../../fleet/trackers/tracker-config-store'
import { asanaRequest, asanaToken } from '../../../../fleet/trackers/asana/asana-client'
import { canUseRepoStore } from '../../../../fleet/trackers/local/local-adapter'
import { TrackerUserError, type TrackerAdapter } from '../../../../fleet/trackers/tracker-adapter'
import type { TaskPatch } from '../../../../../shared/fleet/trackers/tracker-types'
import { listGoals, removeGoal, saveGoal } from '../../../../fleet/trackers/goals/goal-store'
import { localTaskCommits } from '../../../../fleet/trackers/local/local-task-commits'
import type { TaskCommits } from '../../../../../shared/fleet/trackers/task-commits'
import {
  fleetChatWork,
  fleetOverview,
  fleetScope
} from '../../../../fleet/trackers/overview/fleet-overview'
import { summarizeFleetTask } from '../../../../fleet/trackers/summary/fleet-task-summary'

const ACCESS_REFUSAL =
  "An agent's CLI cannot change this host's task trackers over a pairing. Change them in Orca Settings > Integrations."

const repos = (context: Pick<RpcContext, 'runtime'>) => () => context.runtime.listRepos()

/** Goals, blocked and waits-on reach only trackers that keep them, so nothing is silently dropped. */
async function assertPlanning(adapter: TrackerAdapter, patch: TaskPatch): Promise<void> {
  const planning =
    patch.goalId !== undefined ||
    patch.blockedReason !== undefined ||
    patch.waitsOn !== undefined ||
    patch.cameFrom !== undefined
  if (planning && !(await adapter.describe()).capabilities.includes('planning')) {
    unsupported('planning')
  }
}

export const FLEET_TRACKER_METHODS = [
  defineMethod({
    name: 'fleetTrackers.status',
    ...notShared('workspace'),
    params: null,
    handler: async (_params, context) => allTrackerStatuses(repos(context))
  }),
  defineMethod({
    name: 'fleetTrackers.config',
    ...notShared('workspace'),
    params: null,
    handler: async (_params, context) => {
      const config = await readTrackersConfig()
      // Which projects can keep tasks in their own folder on this host.
      const repoStoreAllowed = Object.fromEntries(
        context.runtime.listRepos().map((repo) => [repo.id, canUseRepoStore(repo)])
      )
      return { ...config, repoStoreAllowed }
    }
  }),
  defineMethod({
    name: 'fleetTrackers.saveCustom',
    // A custom tracker runs a command on this host, so only a person may add or change one.
    ...notShared('accounts-admin'),
    params: FleetTrackerCustomConfigParams,
    handler: async (params, context) => {
      assertIntegrationCredentialCaller(context, ACCESS_REFUSAL)
      return saveCustomTracker(params.custom)
    }
  }),
  defineMethod({
    name: 'fleetTrackers.removeCustom',
    ...notShared('accounts-admin'),
    params: FleetTrackerRemoveCustomParams,
    handler: async (params, context) => {
      assertIntegrationCredentialCaller(context, ACCESS_REFUSAL)
      await removeCustomTracker(params.id)
      return { ok: true }
    }
  }),
  defineMethod({
    name: 'fleetTrackers.setLocalStore',
    ...notShared('settings-write'),
    params: FleetTrackerLocalStoreParams,
    handler: async (params, context) => {
      const repo = context.runtime.listRepos().find((candidate) => candidate.id === params.repoId)
      if (!repo) {
        throw new TrackerUserError('That project is not in Orca on this host.')
      }
      if (params.kind === 'repo' && !canUseRepoStore(repo)) {
        throw new TrackerUserError(
          'Tasks can live in the repo only when its files are on this host.'
        )
      }
      await setLocalStoreKind(params.repoId, params.kind)
      return { ok: true }
    }
  }),
  defineMethod({
    name: 'fleetTrackers.asanaConnect',
    ...notShared('accounts-admin'),
    params: FleetTrackerAsanaConnectParams,
    handler: async (params, context) => {
      assertIntegrationCredentialCaller(context, ACCESS_REFUSAL)
      // Check the token before saving it, so a typo never replaces a working one.
      const me = await asanaRequest<{ name: string; email?: string }>(
        '/users/me?opt_fields=name,email',
        { token: params.token }
      )
      await asanaToken.save(params.token)
      return { accountLabel: me.data.email || me.data.name }
    }
  }),
  defineMethod({
    name: 'fleetTrackers.asanaDisconnect',
    ...notShared('accounts-admin'),
    params: null,
    handler: async (_params, context) => {
      assertIntegrationCredentialCaller(context, ACCESS_REFUSAL)
      await asanaToken.clear()
      return { ok: true }
    }
  }),
  defineMethod({
    name: 'fleetTrackers.sources',
    ...notShared('workspace'),
    params: FleetTrackerAdapterParams,
    handler: async (params, context) =>
      (await trackerAdapter(params.adapter, repos(context))).sources()
  }),
  defineMethod({
    name: 'fleetTrackers.search',
    ...notShared('workspace'),
    params: FleetTrackerSearchParams,
    handler: async (params, context) =>
      (await trackerAdapter(params.adapter, repos(context))).search(params.query)
  }),
  defineMethod({
    name: 'fleetTrackers.get',
    ...notShared('workspace'),
    params: FleetTrackerTaskRefParams,
    handler: async ({ ref }, context) =>
      (await trackerAdapter(ref.adapter, repos(context))).get(ref.sourceId, ref.id)
  }),
  defineMethod({
    name: 'fleetTrackers.update',
    ...notShared('workspace'),
    params: FleetTrackerUpdateParams,
    handler: async ({ ref, patch }, context) => {
      const adapter = await trackerAdapter(ref.adapter, repos(context))
      await assertPlanning(adapter, patch)
      return noteFleetTasksChanged(
        await (adapter.update ?? unsupported('update'))(ref.sourceId, ref.id, patch)
      )
    }
  }),
  defineMethod({
    name: 'fleetTrackers.create',
    ...notShared('workspace'),
    params: FleetTrackerCreateParams,
    handler: async (params, context) => {
      const adapter = await trackerAdapter(params.adapter, repos(context))
      await assertPlanning(adapter, params.task)
      return noteFleetTasksChanged(await (adapter.create ?? unsupported('create'))(params.task))
    }
  }),
  defineMethod({
    // Archived workspaces leave the renderer's list; this tells an archive from a delete.
    name: 'fleetTrackers.archivedWorkspaces',
    ...notShared('workspace'),
    params: FleetTrackerWorkspaceIdsParams,
    handler: async ({ ids }, context) => {
      const store = context.runtime.requireStore()
      return ids.filter((id) => store.getWorktreeMeta(id)?.isArchived === true)
    }
  }),
  defineMethod({
    name: 'fleetTrackers.overview',
    ...notShared('workspace'),
    params: null,
    handler: async (_params, context) => fleetOverview(repos(context))
  }),
  defineMethod({
    name: 'fleetTrackers.scope',
    ...notShared('workspace'),
    params: FleetTrackerScopeParams,
    handler: async (scope, context) => fleetScope(repos(context), scope)
  }),
  defineMethod({
    // The goals a chat worked on, for its recap (fleet/plans/work-tracking.md, phase C).
    name: 'fleetTrackers.chatWork',
    ...notShared('workspace'),
    params: FleetTrackerChatWorkParams,
    handler: async ({ chatId }, context) => fleetChatWork(repos(context), chatId)
  }),
  defineMethod({
    name: 'fleetTrackers.goals',
    ...notShared('workspace'),
    params: null,
    handler: async () => listGoals()
  }),
  defineMethod({
    name: 'fleetTrackers.saveGoal',
    ...notShared('workspace'),
    params: FleetTrackerSaveGoalParams,
    handler: async ({ goal }) => noteFleetTasksChanged(await saveGoal(goal))
  }),
  defineMethod({
    name: 'fleetTrackers.removeGoal',
    ...notShared('workspace'),
    params: FleetTrackerGoalIdParams,
    handler: async ({ id }) => noteFleetTasksChanged(await removeGoal(id))
  }),
  defineMethod({
    // A Local task's commits, by their `Task: <KEY>` lines (fleet/plans/work-tracking.md, phase D).
    name: 'fleetTrackers.commits',
    ...notShared('workspace'),
    params: FleetTrackerTaskRefParams,
    handler: async ({ ref }, context): Promise<TaskCommits> => {
      const repo = context.runtime.listRepos().find((candidate) => candidate.id === ref.sourceId)
      if (ref.adapter !== 'local' || !repo) {
        return { head: null, commits: [], note: 'Only Local tasks list their commits.' }
      }
      return localTaskCommits(repo, `LOCAL-${ref.id}`)
    }
  }),
  defineMethod({
    name: 'fleetTrackers.comments',
    ...notShared('workspace'),
    params: FleetTrackerTaskRefParams,
    handler: async ({ ref }, context) =>
      ((await trackerAdapter(ref.adapter, repos(context))).comments ?? unsupported('comments'))(
        ref.sourceId,
        ref.id
      )
  }),
  defineMethod({
    name: 'fleetTrackers.summarize',
    ...notShared('workspace'),
    params: FleetTrackerTaskRefParams,
    handler: async ({ ref }, context) => {
      const adapter = await trackerAdapter(ref.adapter, repos(context))
      const [task, comments] = await Promise.all([
        adapter.get(ref.sourceId, ref.id),
        adapter.comments ? adapter.comments(ref.sourceId, ref.id) : Promise.resolve([])
      ])
      const host = {
        getSettings: () => context.runtime.requireStore().getSettings(),
        getAgentEnvironment: () => context.runtime.getCommitMessageAgentEnvironmentResolvers()
      }
      return summarizeFleetTask(host, task, comments, context.signal)
    }
  }),
  defineMethod({
    name: 'fleetTrackers.addComment',
    ...notShared('workspace'),
    params: FleetTrackerAddCommentParams,
    handler: async ({ ref, bodyMarkdown }, context) =>
      noteFleetTasksChanged(
        await (
          (await trackerAdapter(ref.adapter, repos(context))).addComment ??
          unsupported('addComment')
        )(ref.sourceId, ref.id, bodyMarkdown)
      )
  }),
  defineMethod({
    name: 'fleetTrackers.fields',
    ...notShared('workspace'),
    params: FleetTrackerSourceParams,
    handler: async (params, context) =>
      ((await trackerAdapter(params.adapter, repos(context))).fields ?? unsupported('fields'))(
        params.sourceId
      )
  })
]
