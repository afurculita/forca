// Forca fork: what the icon finder reads, wired to one project on its own host (this computer, an
// SSH host, WSL or a paired server) through the app's repo file reads. Nothing runs a shell.
import type { Repo } from '../../../../../shared/repository/repo-types'
import type {
  IconAiPick,
  IconAiRequest
} from '../../../../../shared/fleet/spaces-icons/icon-ai-pick'
import {
  getRepoExecutionHostId,
  getRepoSshConnectionId,
  parseExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import { composeWorktreeId } from '../../../../../shared/worktree/id'
import { useAppStore } from '@/store/index'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { joinPath } from '@/lib/path'
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { runtimeTargetForOwnerEnvironment } from '@/runtime/rpc/targets/runtime-client-target'
import type { RuntimeFileOperationArgs } from '@/runtime/files/runtime-file-client-types'
import { readRuntimeDirectory } from '@/runtime/files/reads/runtime-directory-read'
import { readRuntimeFileContent } from '@/runtime/files/reads/runtime-file-read-client'
import { statRuntimePath } from '@/runtime/files/metadata/runtime-file-metadata-client'
import { resolveRepositoryGitHubAvatar } from '@/runtime/repository-github/repository-icon-github'
import { getRepoLucideIconOptions } from '@/components/repo/repo-icon'
import type { IconFinderDeps } from './icon-candidates'
import { ICON_READ_MAX_BYTES, repoIconFromFile } from './icon-image'

// The model call starts the Claude CLI; the host allows it a minute.
const AI_TIMEOUT_MS = 75_000
const TEXT_READ_MAX_BYTES = 512 * 1024

function ownerEnvironmentId(repo: Repo): string | null {
  const host = parseExecutionHostId(getRepoExecutionHostId(repo))
  return host?.kind === 'runtime' ? host.environmentId : null
}

/** The project's main checkout as a file-read context, the way its MCP settings read it. */
function repoFileContext(repo: Repo): RuntimeFileOperationArgs {
  const worktrees = selectWorktreesByRepo(useAppStore.getState())?.[repo.id] ?? []
  const main =
    worktrees.find((worktree) => worktree.isMainWorktree) ??
    worktrees.find((worktree) => worktree.path === repo.path)
  return {
    target: runtimeTargetForOwnerEnvironment(ownerEnvironmentId(repo)),
    worktreeId: main?.id ?? composeWorktreeId(repo.id, repo.path),
    worktreePath: main?.path ?? repo.path,
    connectionId: getRepoSshConnectionId(repo) ?? undefined
  }
}

/** The icon names the app can draw for a project, which the model must choose from. */
export function drawableIconNames(): string[] {
  return getRepoLucideIconOptions().map((option) => option.name)
}

/** Runs on this computer with the user's Claude sign-in, whatever host the project is on. */
export function askIconAi(request: IconAiRequest): Promise<IconAiPick | null> {
  return callRuntimeRpc<IconAiPick | null>(
    runtimeTargetForOwnerEnvironment(null),
    'fleetIcons.aiPick',
    request,
    { timeoutMs: AI_TIMEOUT_MS }
  )
}

export function repoIconFinderDeps(repo: Repo): IconFinderDeps {
  const context = repoFileContext(repo)
  const root = context.worktreePath ?? repo.path
  const absolute = (relativePath: string): string =>
    relativePath ? joinPath(root, relativePath) : root
  const read = (relativePath: string) =>
    readRuntimeFileContent({
      target: context.target,
      filePath: absolute(relativePath),
      relativePath,
      worktreeId: context.worktreeId ?? undefined,
      connectionId: context.connectionId
    })
  const sizeOk = async (relativePath: string, max: number): Promise<boolean> =>
    (await statRuntimePath(context, absolute(relativePath))).size <= max
  return {
    listDir: (relativeDir) => readRuntimeDirectory(context, absolute(relativeDir)),
    readText: async (relativePath) => {
      if (!(await sizeOk(relativePath, TEXT_READ_MAX_BYTES))) {
        return null
      }
      const file = await read(relativePath)
      return file.isBinary ? null : file.content
    },
    readImage: async (relativePath) => {
      if (!(await sizeOk(relativePath, ICON_READ_MAX_BYTES))) {
        return null
      }
      return repoIconFromFile(relativePath, await read(relativePath))
    },
    githubAvatar: async () =>
      repo.kind === 'folder'
        ? null
        : (
            await resolveRepositoryGitHubAvatar(
              runtimeTargetForOwnerEnvironment(ownerEnvironmentId(repo)),
              repo
            )
          ).repoIcon,
    askAi: (about) =>
      askIconAi({
        repoId: repo.id,
        name: repo.displayName,
        description: about.description,
        readme: about.readme,
        iconNames: drawableIconNames()
      })
  }
}
