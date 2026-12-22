// Forca fork: one gh session per repo read for the right-sidebar GitHub tab (fleet/plans/github-sidebar.md).
import {
  withGitHubRepoExecution,
  type LocalGitExecOptions
} from '../../github/repositories/github-repository-identity'
import { resolveGitHubRepoExecution } from '../../github/repositories/github-api-repository'
import {
  ghExecFileAsync,
  type GhExecOptions
} from '../../git/command-runner/hosted-cli/gh-exec-file'
import { acquire, release } from '../../github/execution/github-operation-slots'
import { extractExecError } from '../../git/command-runner/process-capture/exec-error'
import type { GitHubRepositoryIdentity } from '../../../shared/github/repositories/repository-identity'
import type {
  GitHubRepoFailure,
  GitHubRepoResult
} from '../../../shared/fleet/github-repo/github-repo-types'

export type FleetGitHubTarget = {
  repoPath: string
  connectionId: string | null
  localGitOptions: LocalGitExecOptions
}

export type RepoGh = {
  ownerRepo: GitHubRepositoryIdentity
  /** `repos/{owner}/{repo}`: gh runs with no cwd, so every path names the repo (SSH workspaces). */
  repoPath: string
  getJson: (path: string) => Promise<unknown>
  getText: (path: string, maxBuffer: number) => Promise<string>
  post: (path: string) => Promise<void>
  graphql: (query: string, variables: Record<string, string | number>) => Promise<unknown>
}

const ESCAPE_FLAG = '--allow-escape-sequences'

async function run(args: string[], options: GhExecOptions): Promise<string> {
  await acquire()
  try {
    return (await ghExecFileAsync(args, options)).stdout
  } finally {
    release()
  }
}

export function ghFailure(err: unknown): GitHubRepoFailure {
  const { stderr } = extractExecError(err)
  const text = (stderr || (err instanceof Error ? err.message : String(err))).trim()
  return {
    ok: false,
    error: text.split('\n')[0]?.slice(0, 300) || 'GitHub request failed',
    noAccess: isNoAccess(text) || undefined
  }
}

export function isNoAccess(text: string): boolean {
  return /HTTP 403|Resource not accessible|must have admin rights|Advanced Security must be enabled/i.test(
    text
  )
}

export function isNotFound(err: unknown): boolean {
  return /HTTP 404/.test(extractExecError(err).stderr)
}

export async function withRepoGh<T>(
  target: FleetGitHubTarget,
  read: (gh: RepoGh) => Promise<GitHubRepoResult<T>>
): Promise<GitHubRepoResult<T>> {
  const { repoPath, connectionId, localGitOptions } = target
  try {
    return await withGitHubRepoExecution(repoPath, connectionId, localGitOptions, async () => {
      const { ownerRepo, ghOptions } = await resolveGitHubRepoExecution(
        repoPath,
        undefined,
        connectionId,
        localGitOptions
      )
      if (!ownerRepo) {
        return { ok: false, error: 'This workspace has no GitHub repository.', noRepo: true }
      }
      const parse = (stdout: string): unknown => (stdout.trim() ? JSON.parse(stdout) : null)
      return read({
        ownerRepo,
        repoPath: `repos/${ownerRepo.owner}/${ownerRepo.repo}`,
        getJson: async (path) => parse(await run(['api', path], ghOptions)),
        getText: async (path, maxBuffer) => {
          const options = { ...ghOptions, maxBuffer }
          try {
            return await run(['api', path, ESCAPE_FLAG], options)
          } catch (err) {
            // Why: older gh has no escape flag; newer gh refuses log output without it.
            if (!/unknown flag/i.test(extractExecError(err).stderr)) {
              throw err
            }
            return run(['api', path], options)
          }
        },
        post: async (path) => {
          await run(['api', '-X', 'POST', path], { ...ghOptions, idempotent: false })
        },
        graphql: async (query, variables) => {
          const args = ['api', 'graphql', '-f', `query=${query}`]
          for (const [key, value] of Object.entries(variables)) {
            args.push(typeof value === 'number' ? '-F' : '-f', `${key}=${value}`)
          }
          return parse(await run(args, ghOptions))
        }
      })
    })
  } catch (err) {
    return ghFailure(err)
  }
}

export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

export function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

export function str(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null
}

export function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}
