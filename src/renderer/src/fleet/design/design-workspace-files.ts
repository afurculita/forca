// File access for design artifacts, routed like every other workspace file (local, SSH, remote runtime).
import { useAppStore } from '@/store'
import { getIndexedWorktreeMap } from '@/store/slices/worktrees/listing/worktree-catalog-index'
import {
  selectFolderWorkspaces,
  selectWorktreesByRepo
} from '@/store/workspaces/catalog/workspace-record-fields'
import { buildWorkspaceFileContext } from '@/runtime/files/workspace-file-host-routing'
import { readWorktreeFileContent } from '@/runtime/files/reads/runtime-file-read-client'
import {
  createRuntimePath,
  writeRuntimeFile
} from '@/runtime/files/mutations/runtime-file-mutation-client'
import { captureDirectSshMutationExpectation } from '@/runtime/hosts/ssh/ssh-mutation-expectation'
import type { RuntimeFileOperationArgs } from '@/runtime/files/runtime-file-client-types'
import { parseWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'

export type DesignWorkspace = {
  worktreeId: string
  root: string
  context: RuntimeFileOperationArgs
}

/** A worktree id or folder-workspace key as its root folder and file context; null if this window doesn't list it. */
export function resolveDesignWorkspace(
  worktreeId: string,
  runtimeEnvironmentId?: string | null
): DesignWorkspace | null {
  const state = useAppStore.getState()
  const scope = parseWorkspaceKey(worktreeId)
  const root =
    scope?.type === 'folder'
      ? (selectFolderWorkspaces(state)?.find((entry) => entry.id === scope.folderWorkspaceId)
          ?.folderPath ?? null)
      : (getIndexedWorktreeMap(selectWorktreesByRepo(state)).get(worktreeId)?.path ?? null)
  if (!root) {
    return null
  }
  const context = buildWorkspaceFileContext(worktreeId, root, runtimeEnvironmentId)
  const ssh = context.connectionId
    ? captureDirectSshMutationExpectation(state, context.connectionId, runtimeEnvironmentId)
    : {}
  return { worktreeId, root, context: { ...context, ...ssh } }
}

/** Joins a workspace-relative path with the root's own separator. */
export function designWorkspacePath(workspace: DesignWorkspace, relativePath: string): string {
  const separator = workspace.root.includes('\\') && !workspace.root.includes('/') ? '\\' : '/'
  const parts = relativePath.split(/[\\/]/).filter((part) => part !== '' && part !== '.')
  return [workspace.root.replace(/[\\/]+$/, ''), ...parts].join(separator)
}

/** The file's text, or null when it is missing or unreadable. */
export async function readDesignFile(
  workspace: DesignWorkspace,
  relativePath: string
): Promise<string | null> {
  try {
    const result = await readWorktreeFileContent(
      workspace.context,
      designWorkspacePath(workspace, relativePath)
    )
    return result.isBinary ? null : result.content
  } catch {
    return null
  }
}

function parentOf(relativePath: string): string | null {
  const index = relativePath.lastIndexOf('/')
  return index > 0 ? relativePath.slice(0, index) : null
}

/** Writes text, creating parent folders first. */
export async function writeDesignFile(
  workspace: DesignWorkspace,
  relativePath: string,
  content: string
): Promise<void> {
  const parent = parentOf(relativePath)
  if (parent) {
    // Why: createDir refuses an existing folder; that is the common case and is fine.
    await createRuntimePath(
      workspace.context,
      designWorkspacePath(workspace, parent),
      'directory'
    ).catch(() => undefined)
  }
  const result = await writeRuntimeFile(
    workspace.context,
    designWorkspacePath(workspace, relativePath),
    content
  )
  if (result && typeof result === 'object' && 'ok' in result && result.ok === false) {
    throw new Error(`Could not write ${relativePath}`)
  }
}
