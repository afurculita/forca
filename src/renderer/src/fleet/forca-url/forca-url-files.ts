// Forca fork (FOR-423): `file:///abs/path#L42C5` and web URLs. A file opens in the workspace whose
// folder holds it, through the same `files.open` call `orca file open --line --column` makes; a file
// no workspace holds opens in a browser tab. A web URL lands like a link from another app.
import { useAppStore } from '@/store/index'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import type { AppState } from '@/store/types'
import { translate } from '@/i18n/i18n'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { activateAndRevealWorktreeWithOutcome } from '@/lib/workspace/activation/worktree-activation'
import { openTabIn } from '@/fleet/browser/sidebar-tabs/open-tabs'
import { landOutsideLink } from '@/fleet/link-routing/land-link'
import { formatForcaUrl } from '../../../../shared/fleet/forca-url/forca-url-format'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'
import type { Worktree } from '../../../../shared/worktree/types'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { gone, goneQuietly, OPENED, type NavigateOutcome } from './forca-url-outcome'

const LOCAL_TARGET: RuntimeClientTarget = { kind: 'local' }

type FileHome = { worktreeId: string; relativePath: string }

/** The live local workspace whose folder holds `path`, the deepest one when folders nest. */
export function fileHome(
  worktreesByRepo: AppState['worktreesByRepo'],
  path: string
): FileHome | null {
  let best: Pick<Worktree, 'id' | 'path'> | null = null
  for (const worktrees of Object.values(worktreesByRepo)) {
    for (const worktree of worktrees) {
      const local = !worktree.hostId || worktree.hostId === LOCAL_EXECUTION_HOST_ID
      const folder = worktree.path.replace(/\/+$/, '')
      if (
        !local ||
        worktree.isArchived ||
        !folder ||
        !path.startsWith(`${folder}/`) ||
        (best && best.path.length >= folder.length)
      ) {
        continue
      }
      best = { id: worktree.id, path: folder }
    }
  }
  return best ? { worktreeId: best.id, relativePath: path.slice(best.path.length + 1) } : null
}

export async function openFileUrl(
  path: string,
  line: number | null,
  column: number | null
): Promise<NavigateOutcome> {
  const state = useAppStore.getState()
  const home = fileHome(selectWorktreesByRepo(state), path)
  if (!home) {
    if (!state.activeWorktreeId) {
      return gone(
        'file',
        translate('fleet.forcaUrl.fileNoWorkspace', 'No workspace holds this file')
      )
    }
    openTabIn(state.activeWorktreeId, formatForcaUrl({ kind: 'file', path, line, column }))
    return OPENED
  }
  const outcome = activateAndRevealWorktreeWithOutcome(home.worktreeId)
  if (!('opened' in outcome)) {
    return outcome.refused.failureNotified ? goneQuietly('file') : gone('workspace')
  }
  try {
    await callRuntimeRpc(LOCAL_TARGET, 'files.open', {
      worktree: `id:${home.worktreeId}`,
      relativePath: home.relativePath,
      navigation: 'host',
      ...(line === null ? {} : { line, ...(column === null ? {} : { column }) })
    })
    return OPENED
  } catch {
    return gone('file')
  }
}

export async function openWebUrl(url: string): Promise<NavigateOutcome> {
  await landOutsideLink(url)
  return OPENED
}
