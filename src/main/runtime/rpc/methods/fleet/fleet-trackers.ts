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
  saveCustomTracker
} from '../../../../fleet/trackers/tracker-config-store'
import { asanaRequest, asanaToken } from '../../../../fleet/trackers/asana/asana-client'
import { canUseRepoStore, placeFor } from '../../../../fleet/trackers/local/local-task-place'
import { changeLocalStore } from '../../../../fleet/trackers/local/local-store-change'
import { TrackerUserError } from '../../../../fleet/trackers/tracker-adapter'
import { localTaskCommits } from '../../../../fleet/trackers/local/local-task-commits'
import { localKeysFor, localKeysOf } from '../../../../fleet/trackers/local/local-task-keys'
import { keyNames } from '../../../../../shared/fleet/trackers/task-keys'
import type { TaskCommits } from '../../../../../shared/fleet/trackers/task-commits'
import {
  fleetChatWork,
  fleetOverview,
  fleetScope
} from '../../../../fleet/trackers/overview/fleet-overview'
import { summarizeFleetTask } from '../../../../fleet/trackers/summary/fleet-task-summary'
import { assertKeptFields, FLEET_TRACKER_HISTORY_METHODS } from './fleet-tracker-history-methods'
import { FLEET_TRACKER_KEY_METHODS } from './fleet-tracker-key-methods'
import { FLEET_TRACKER_GOAL_METHODS } from './fleet-tracker-goal-methods'
import { FLEET_TRACKER_TIDY_METHODS } from './fleet-tracker-tidy-methods'
import { FLEET_TRACKER_CHECK_METHODS } from './fleet-tracker-check-methods'
import { FLEET_TRACKER_TAB_METHODS } from './fleet-tracker-tab-methods'
import { FLEET_TRACKER_BOT_METHODS } from './fleet-tracker-bot-methods'

const ACCESS_REFUSAL =
  "An agent's CLI cannot change this host's task trackers over a pairing. Change them in Orca Settings > Integrations."

const repos = (context: Pick<RpcContext, 'runtime'>) => () =>
  context.runtime.parts.catalog.listRepos()

export const FLEET_TRACKER_METHODS = [
  ...FLEET_TRACKER_HISTORY_METHODS,
  ...FLEET_TRACKER_KEY_METHODS,
  ...FLEET_TRACKER_GOAL_METHODS,
  ...FLEET_TRACKER_TIDY_METHODS,
  ...FLEET_TRACKER_CHECK_METHODS,
  ...FLEET_TRACKER_TAB_METHODS,
  ...FLEET_TRACKER_BOT_METHODS,
  defineMethod({
    name: 'fleetTrackers.status',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: null,
    handler: async (_params, context) => allTrackerStatuses(repos(context))
  }),
  defineMethod({
    name: 'fleetTrackers.config',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: null,
    handler: async (_params, context) => {
      const config = await readTrackersConfig()
      const repos = context.runtime.parts.catalog.listRepos()
      // Which projects can keep tasks in their own folder on this host.
      const repoStoreAllowed = Object.fromEntries(
        repos.map((repo) => [repo.id, canUseRepoStore(repo)])
      )
      // Where each project's tasks live now, with the default filled in for projects with no choice.
      const places = await Promise.all(repos.map((repo) => placeFor(repo, config)))
      const localStores = Object.fromEntries(repos.map((repo, i) => [repo.id, places[i].kind]))
      const localKeys = Object.fromEntries(await localKeysOf(repos))
      return { ...config, localStores, localKeys, repoStoreAllowed }
    }
  }),
  defineMethod({
    name: 'fleetTrackers.saveCustom',
    callers: { phone: 'refused', teammate: 'refused' },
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
    callers: { phone: 'refused', teammate: 'refused' },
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
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('settings-write'),
    params: FleetTrackerLocalStoreParams,
    handler: async (params, context) => {
      const repo = context.runtime.parts.catalog
        .listRepos()
        .find((candidate) => candidate.id === params.repoId)
      if (!repo) {
        throw new TrackerUserError('That project is not in Orca on this host.')
      }
      const repos = context.runtime.parts.catalog.listRepos()
      return noteFleetTasksChanged(
        await changeLocalStore(repo, repos, params.kind, params.folder ?? null)
      )
    }
  }),
  defineMethod({
    name: 'fleetTrackers.asanaConnect',
    callers: { phone: 'refused', teammate: 'refused' },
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
    callers: { phone: 'refused', teammate: 'refused' },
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
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerAdapterParams,
    handler: async (params, context) =>
      (await trackerAdapter(params.adapter, repos(context))).sources()
  }),
  defineMethod({
    name: 'fleetTrackers.search',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerSearchParams,
    handler: async (params, context) =>
      (await trackerAdapter(params.adapter, repos(context))).search(params.query)
  }),
  defineMethod({
    name: 'fleetTrackers.get',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerTaskRefParams,
    handler: async ({ ref }, context) =>
      (await trackerAdapter(ref.adapter, repos(context))).get(ref.sourceId, ref.id)
  }),
  defineMethod({
    name: 'fleetTrackers.update',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerUpdateParams,
    handler: async ({ ref, patch }, context) => {
      const adapter = await trackerAdapter(ref.adapter, repos(context))
      await assertKeptFields(adapter, patch)
      return noteFleetTasksChanged(
        await (adapter.update ?? unsupported('update'))(ref.sourceId, ref.id, patch)
      )
    }
  }),
  defineMethod({
    name: 'fleetTrackers.create',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerCreateParams,
    handler: async (params, context) => {
      const adapter = await trackerAdapter(params.adapter, repos(context))
      await assertKeptFields(adapter, params.task)
      return noteFleetTasksChanged(await (adapter.create ?? unsupported('create'))(params.task))
    }
  }),
  defineMethod({
    // Archived workspaces leave the renderer's list; this tells an archive from a delete.
    name: 'fleetTrackers.archivedWorkspaces',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerWorkspaceIdsParams,
    handler: async ({ ids }, context) => {
      const store = context.runtime.parts.host.requireStore()
      return ids.filter((id) => store.getWorktreeMeta(id)?.isArchived === true)
    }
  }),
  defineMethod({
    name: 'fleetTrackers.overview',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: null,
    handler: async (_params, context) => fleetOverview(repos(context))
  }),
  defineMethod({
    name: 'fleetTrackers.scope',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerScopeParams,
    handler: async (scope, context) => fleetScope(repos(context), scope)
  }),
  defineMethod({
    // The goals a chat worked on, for its recap (fleet/plans/work-tracking.md, phase C).
    name: 'fleetTrackers.chatWork',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerChatWorkParams,
    handler: async ({ chatId }, context) => fleetChatWork(repos(context), chatId)
  }),
  defineMethod({
    // A Local task's commits, by their `Task: <KEY>` lines (fleet/plans/work-tracking.md, phase D).
    name: 'fleetTrackers.commits',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerTaskRefParams,
    handler: async ({ ref }, context): Promise<TaskCommits> => {
      const repo = context.runtime.parts.catalog
        .listRepos()
        .find((candidate) => candidate.id === ref.sourceId)
      if (ref.adapter !== 'local' || !repo) {
        return {
          head: null,
          commits: [],
          added: 0,
          removed: 0,
          note: 'Only Local tasks list their commits.'
        }
      }
      const keys = await localKeysFor(repo, context.runtime.parts.catalog.listRepos())
      return localTaskCommits(repo, keyNames(keys, ref.id))
    }
  }),
  defineMethod({
    name: 'fleetTrackers.comments',
    callers: { phone: 'refused', teammate: 'refused' },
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
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerTaskRefParams,
    handler: async ({ ref }, context) => {
      const adapter = await trackerAdapter(ref.adapter, repos(context))
      const [task, comments] = await Promise.all([
        adapter.get(ref.sourceId, ref.id),
        adapter.comments ? adapter.comments(ref.sourceId, ref.id) : Promise.resolve([])
      ])
      const host = {
        getSettings: () => context.runtime.parts.host.requireStore().getSettings(),
        getAgentEnvironment: () =>
          context.runtime.parts.host.accounts.getCommitMessageAgentEnvironment()
      }
      return summarizeFleetTask(host, task, comments, context.signal)
    }
  }),
  defineMethod({
    name: 'fleetTrackers.addComment',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerAddCommentParams,
    handler: async ({ ref, bodyMarkdown, at, actor }, context) => {
      const adapter = await trackerAdapter(ref.adapter, repos(context))
      await assertKeptFields(adapter, { at })
      return noteFleetTasksChanged(
        await (adapter.addComment ?? unsupported('addComment'))(
          ref.sourceId,
          ref.id,
          bodyMarkdown,
          at || actor ? { ...(at ? { at } : {}), ...(actor ? { actor } : {}) } : undefined
        )
      )
    }
  }),
  defineMethod({
    name: 'fleetTrackers.fields',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetTrackerSourceParams,
    handler: async (params, context) =>
      ((await trackerAdapter(params.adapter, repos(context))).fields ?? unsupported('fields'))(
        params.sourceId
      )
  })
]
