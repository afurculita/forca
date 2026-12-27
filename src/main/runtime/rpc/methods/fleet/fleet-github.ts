// Forca fork: runtime methods behind the right-sidebar GitHub tab (fleet/plans/github-sidebar.md).
import { defineMethod, notShared } from '../../core'
import {
  FleetGitHubFailureParams,
  FleetGitHubRepoParams,
  FleetGitHubRerunParams,
  FleetGitHubRunParams,
  FleetGitHubSectionParams
} from '../../../../../shared/rpc-contract/fleet/fleet-github-params'
import { getRepoRoutingConnectionId } from '../../../../../shared/execution-host/execution-host'
import { readGitHubRepoPathUnlessWslStopped } from '../../../../github/repositories/github-repo-routing'
import {
  cancelRepoRun,
  getRepoSection,
  getRunFailureContext,
  getRunStatus,
  rerunRepoRun,
  type FleetGitHubTarget
} from '../../../../fleet/github-repo/github-repo'
import type { OrcaRuntimeService } from '../../../orca-runtime'

/** Polls never boot a stopped WSL distro; a user act (wakeWslDistro) may. */
async function onRepo<T>(
  runtime: OrcaRuntimeService,
  params: { repo: string; wakeWslDistro?: boolean },
  read: (target: FleetGitHubTarget) => Promise<T>
): Promise<T> {
  const { catalog } = runtime.parts
  const repo = await catalog.resolveRepoSelector(params.repo)
  const localGitArgs = catalog.getLocalGitExecutionOptionArgs(repo)
  const target: FleetGitHubTarget = {
    repoPath: repo.path,
    connectionId: getRepoRoutingConnectionId(repo),
    localGitOptions: localGitArgs[0] ?? {}
  }
  return readGitHubRepoPathUnlessWslStopped(
    repo.path,
    localGitArgs[0]?.wslDistro,
    () => read(target),
    params.wakeWslDistro ? { wake: true } : {}
  )
}

export const FLEET_GITHUB_METHODS = [
  defineMethod({
    name: 'fleetGitHub.runStatus',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetGitHubRepoParams,
    handler: async (params, { runtime }) => onRepo(runtime, params, getRunStatus)
  }),
  defineMethod({
    name: 'fleetGitHub.repoSection',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetGitHubSectionParams,
    handler: async (params, { runtime }) =>
      onRepo(runtime, params, (target) => getRepoSection(target, params.section))
  }),
  defineMethod({
    name: 'fleetGitHub.cancelRun',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetGitHubRunParams,
    handler: async (params, { runtime }) =>
      onRepo(runtime, { ...params, wakeWslDistro: true }, (target) =>
        cancelRepoRun(target, params.runId)
      )
  }),
  defineMethod({
    name: 'fleetGitHub.rerunRun',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetGitHubRerunParams,
    handler: async (params, { runtime }) =>
      onRepo(runtime, { ...params, wakeWslDistro: true }, (target) =>
        rerunRepoRun(target, params.runId, params.failedOnly === true)
      )
  }),
  defineMethod({
    name: 'fleetGitHub.runFailureContext',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetGitHubFailureParams,
    handler: async (params, { runtime }) =>
      onRepo(runtime, { ...params, wakeWslDistro: true }, (target) =>
        getRunFailureContext(target, params.runId, params.withLogs !== false)
      )
  })
]
