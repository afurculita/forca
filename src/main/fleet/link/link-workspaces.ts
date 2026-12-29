import { mainProcessState } from '../../startup/main-process-state'
import { focusExistingWindow } from '../../startup/main-window/main-window-actions'
import { isBackgroundLaunch } from '../../window/activation/foreground-activation-policy'
import type { FleetLinkWorkspace } from '../../../shared/fleet/link-window-types'
import type { RuntimeWorktreeRecord } from '../../../shared/worktree/catalog/runtime-worktree-contracts'

const LIST_LIMIT = 10_000

function requireRuntime() {
  const runtime = mainProcessState.core.runtime
  if (!runtime) {
    throw new Error('Forca is still starting. Try again in a moment.')
  }
  return runtime
}

/** Pinned first, then the sidebar's manual order, then newest; children keep this order under their parent. */
function compareRows(a: RuntimeWorktreeRecord, b: RuntimeWorktreeRecord): number {
  if (a.isPinned !== b.isPinned) {
    return a.isPinned ? -1 : 1
  }
  const manualA = a.manualOrder ?? Number.POSITIVE_INFINITY
  const manualB = b.manualOrder ?? Number.POSITIVE_INFINITY
  if (manualA !== manualB) {
    return manualA - manualB
  }
  return b.sortOrder - a.sortOrder
}

export async function listLinkWorkspaces(): Promise<FleetLinkWorkspace[]> {
  const runtime = requireRuntime()
  const repos = new Map(runtime.parts.catalog.listVisibleRepos().map((repo) => [repo.id, repo]))
  const { worktrees } = await runtime.parts.catalog.listManagedWorktrees(undefined, LIST_LIMIT)
  return worktrees
    .filter((worktree) => !worktree.isArchived && repos.has(worktree.repoId))
    .sort(compareRows)
    .map((worktree) => {
      const repo = repos.get(worktree.repoId)
      return {
        id: worktree.id,
        parentId: worktree.parentWorktreeId,
        name: worktree.displayName,
        projectName: repo?.displayName ?? '',
        color: repo?.badgeColor ?? '',
        isPinned: worktree.isPinned
      }
    })
}

/** Open the page as a tab in the workspace, switch the window there and bring it forward. */
export async function sendToWorkspace(url: string, workspaceId: string): Promise<void> {
  const runtime = requireRuntime()
  const selector = `id:${workspaceId}`
  await runtime.browserTabCreate({ url, worktree: selector, activate: true, navigation: 'all' })
  await runtime.parts.workspaces.activateManagedWorktree(selector, {
    navigation: 'host',
    notifyClients: true,
    reader: undefined
  })
  focusExistingWindow({ background: isBackgroundLaunch() })
}
