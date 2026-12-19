// Forca fork (FOR-423): `forca://tasks`, `forca://tasks/FOR-12` and stored `forca-task:///` links.
// A key's prefix names a project through the Local tracker's keys (the CLI's projectOfPrefix does
// the same in src/cli/fleet/fleet-task-arg.ts); the task then opens the way Cmd-J opens one.
import { useAppStore } from '@/store/index'
import { navigateFromRail } from '@/components/app-rail/app-rail-navigation'
import { fleetTrackersClient } from '@/fleet/trackers/fleet-trackers-client'
import { requestFleetTaskOpen } from '@/fleet/trackers/task-page/fleet-task-open-request'
import { parseTaskKey, prefixesOf } from '../../../../shared/fleet/trackers/task-keys'
import type { FleetTaskRef } from '../../../../shared/fleet/trackers/tracker-types'
import { getRepoIdFromWorktreeId } from '../../../../shared/worktree/id'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { formatForcaUrl } from '../../../../shared/fleet/forca-url/forca-url-format'
import { gone, OPENED, type NavigateOutcome } from './forca-url-outcome'
import { openPageTabAt } from './forca-url-pages'

const LOCAL: RuntimeClientTarget = { kind: 'local' }

function openTasks(ref: FleetTaskRef | null): void {
  navigateFromRail(() => {
    const state = useAppStore.getState()
    if (state.activeView === 'settings') {
      state.closeSettingsPage()
    }
    if (ref) {
      requestFleetTaskOpen(ref)
    }
    useAppStore
      .getState()
      .openTaskPage({ taskSource: 'fleet' }, { recordTasksInteraction: ref === null })
  })
}

export function openTasksUrl(): NavigateOutcome {
  // In the workspace on screen, Tasks opens as a tab (FOR-430); else full window.
  if (openPageTabAt(formatForcaUrl({ kind: 'tasks' }))) {
    return OPENED
  }
  openTasks(null)
  return OPENED
}

/** The Local task a key like FOR-12 names, or null when no project, or more than one, uses it. */
export async function refOfTaskKey(key: string): Promise<FleetTaskRef | null> {
  const parsed = parseTaskKey(key)
  if (!parsed) {
    return null
  }
  const config = await fleetTrackersClient(LOCAL).config()
  const owners = Object.entries(config.localKeys ?? {})
    .filter(([, keys]) => prefixesOf(keys).includes(parsed.prefix))
    .map(([repoId]) => repoId)
  const active = useAppStore.getState().activeWorktreeId
  const activeRepo = active ? getRepoIdFromWorktreeId(active) : null
  // Two clones of one repo can share a prefix (and LOCAL names every project): the active one wins.
  const sourceId =
    owners.length === 1 ? owners[0] : (owners.find((owner) => owner === activeRepo) ?? null)
  return sourceId ? { adapter: 'local', sourceId, id: parsed.id } : null
}

/**
 * Local tasks are checked first, so a deleted one says it is gone; other trackers' pages show their
 * own errors. Gives the task's key when it has one, else true.
 */
async function taskCheck(ref: FleetTaskRef): Promise<string | boolean> {
  if (ref.adapter !== 'local') {
    return true
  }
  try {
    return (await fleetTrackersClient(LOCAL).get(ref)).key ?? true
  } catch {
    return false
  }
}

/** A task with a key opens in the Tasks tab at forca://tasks/<key> (FOR-430); else full window. */
function openTaskHere(ref: FleetTaskRef, key: string | boolean): void {
  if (typeof key === 'string' && openPageTabAt(formatForcaUrl({ kind: 'task', key }))) {
    return
  }
  openTasks(ref)
}

export async function openTaskRef(ref: FleetTaskRef): Promise<NavigateOutcome> {
  const check = await taskCheck(ref)
  if (!check) {
    return gone('task-ref')
  }
  openTaskHere(ref, check)
  return OPENED
}

export async function openTaskKey(key: string): Promise<NavigateOutcome> {
  const ref = await refOfTaskKey(key).catch(() => null)
  const check = ref ? await taskCheck(ref) : false
  if (!ref || !check) {
    return gone('task')
  }
  openTaskHere(ref, check)
  return OPENED
}
