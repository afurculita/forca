// Finds the designs in every workspace this window lists. Reads only `design/` and each design.json.
import { useAppStore } from '@/store'
import { getIndexedAllWorktrees } from '@/store/slices/worktrees/listing/worktree-catalog-index'
import {
  selectFolderWorkspaces,
  selectWorktreesByRepo
} from '@/store/workspaces/catalog/workspace-record-fields'
import { readRuntimeDirectory } from '@/runtime/files/reads/runtime-directory-read'
import { folderWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'
import { DESIGN_ROOT } from '../../../../../shared/fleet/design/design-artifact'
import {
  designSlugsInFolder,
  sortDesignListings,
  type DesignListing
} from '../../../../../shared/fleet/design/design-library'
import { readDesignManifest } from '../design-actions'
import { designWorkspacePath, resolveDesignWorkspace } from '../design-workspace-files'

/** Why: a slow or offline remote host must not hold up the local list. */
const WORKSPACE_SCAN_TIMEOUT_MS = 5_000

type WorkspaceRef = { id: string; name: string }

function listedWorkspaces(): WorkspaceRef[] {
  const state = useAppStore.getState()
  const worktrees = getIndexedAllWorktrees(selectWorktreesByRepo(state))
    .filter((worktree) => !worktree.isArchived)
    .map((worktree) => ({ id: worktree.id, name: worktree.displayName }))
  const folders = (selectFolderWorkspaces(state) ?? [])
    .filter((folder) => !folder.isArchived)
    .map((folder) => ({ id: folderWorkspaceKey(folder.id), name: folder.name }))
  return [...worktrees, ...folders]
}

async function scanWorkspace(ref: WorkspaceRef): Promise<DesignListing[]> {
  const workspace = resolveDesignWorkspace(ref.id)
  if (!workspace) {
    return []
  }
  const entries = await readRuntimeDirectory(
    workspace.context,
    designWorkspacePath(workspace, DESIGN_ROOT)
  )
  return Promise.all(
    designSlugsInFolder(entries).map(async (slug) => ({
      workspaceId: ref.id,
      workspaceName: ref.name,
      slug,
      manifest: await readDesignManifest(workspace, slug)
    }))
  )
}

function withTimeout<T>(promise: Promise<T>, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), WORKSPACE_SCAN_TIMEOUT_MS)
    promise.then(resolve, () => resolve(fallback)).finally(() => clearTimeout(timer))
  })
}

/** Every design in this window, newest first. Workspaces without a `design/` folder are skipped quietly. */
export async function listDesigns(): Promise<DesignListing[]> {
  const perWorkspace = await Promise.all(
    listedWorkspaces().map((ref) =>
      // Why the wrapper: resolveDesignWorkspace throws for a host with no runtime target.
      withTimeout(
        Promise.resolve().then(() => scanWorkspace(ref)),
        []
      )
    )
  )
  return sortDesignListings(perWorkspace.flat())
}
