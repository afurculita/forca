// Forca fork: when the right-sidebar GitHub tab asks GitHub again (fleet/plans/github-sidebar.md,
// "Keeping it fresh, cheaply"). Only what is on screen refreshes, only while the window is shown.
import { useEffect } from 'react'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { getPRAutoRefreshCadence } from '../../../../shared/source-control/hosted-review/review-refresh-policy'
import {
  ISSUE_QUERIES,
  PR_QUERIES,
  readRunStatus,
  readSection,
  readWorkItemCount,
  readWorkItems,
  type GitHubSidebarRepo
} from './github-sidebar-client'
import { repoView, setEntry, setError, type WorkItemList } from './github-sidebar-store'

/** What one fetch fills: the run status call also brings the runs list. */
export type GitHubSidebarFetch = 'status' | 'prs' | 'issues' | SectionFetch
type SectionFetch = 'branches' | 'releases' | 'deployments' | 'alerts'

export const SECTION_ROWS = 5
const TICK_MS = 5_000
const RUNNING_TTL_MS = 15_000
const TTL_MS: Record<GitHubSidebarFetch, number> = {
  status: 60_000,
  prs: 5 * 60_000,
  issues: 5 * 60_000,
  branches: 5 * 60_000,
  releases: 5 * 60_000,
  deployments: 5 * 60_000,
  // Why: alerts change slowly, and a 403 (no access) should not be asked again often.
  alerts: 15 * 60_000
}
const CADENCE_FACTOR = { default: 1, reduced: 2, minimal: 4, off: Number.POSITIVE_INFINITY }

const inflight = new Map<string, Promise<void>>()

export function repoKey(repo: GitHubSidebarRepo): string {
  const host = repo.target.kind === 'environment' ? repo.target.environmentId : 'local'
  return `${host}|${repo.repoId}`
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

async function workItems(
  repo: GitHubSidebarRepo,
  [forYouQuery, allQuery]: readonly [string, string]
): Promise<WorkItemList> {
  const [forYou, all, total] = await Promise.all([
    readWorkItems(repo, forYouQuery, SECTION_ROWS),
    readWorkItems(repo, allQuery, SECTION_ROWS),
    readWorkItemCount(repo, allQuery)
  ])
  const seen = new Set(forYou.map((item) => item.number))
  return {
    items: [...forYou, ...all.filter((item) => !seen.has(item.number))].slice(0, SECTION_ROWS),
    total,
    forYou: forYou.length
  }
}

async function fetchSection(
  repo: GitHubSidebarRepo,
  key: string,
  name: SectionFetch,
  wake: boolean
): Promise<void> {
  const result = await readSection(repo, name, wake)
  if (!result.ok) {
    setError(key, name, result.error, result.noRepo === true)
    return
  }
  const { data } = result
  switch (data.section) {
    case 'branches':
      setEntry(key, 'branches', data.branches)
      return
    case 'releases':
      setEntry(key, 'releases', data.releases)
      return
    case 'deployments':
      setEntry(key, 'deployments', data.deployments)
      return
    case 'alerts':
      setEntry(key, 'alerts', data.alerts)
  }
}

async function fetchOne(
  repo: GitHubSidebarRepo,
  key: string,
  name: GitHubSidebarFetch,
  wake: boolean
): Promise<void> {
  try {
    if (name === 'status') {
      const result = await readRunStatus(repo, wake)
      if (!result.ok) {
        setError(key, 'status', result.error, result.noRepo === true)
        return
      }
      setEntry(key, 'status', result.status)
      setEntry(key, 'runs', result.runs)
      return
    }
    if (name === 'prs' || name === 'issues') {
      setEntry(key, name, await workItems(repo, name === 'prs' ? PR_QUERIES : ISSUE_QUERIES))
      return
    }
    await fetchSection(repo, key, name, wake)
  } catch (err) {
    setError(key, name, message(err))
  }
}

const NO_REPO_RECHECK_MS = 10 * 60_000

function isStale(key: string, name: GitHubSidebarFetch): boolean {
  const view = repoView(key)
  const last = Math.max(view.entries[name]?.at ?? 0, view.errors[name]?.at ?? 0)
  if (last === 0) {
    return true
  }
  if (view.noRepo) {
    return Date.now() - last >= NO_REPO_RECHECK_MS
  }
  const running = (view.entries.status?.data.running ?? 0) > 0
  const ttl = name === 'status' && running ? RUNNING_TTL_MS : TTL_MS[name]
  return Date.now() - last >= ttl * CADENCE_FACTOR[getPRAutoRefreshCadence()]
}

/** `force`: the refresh button, a user act that may also wake a stopped WSL distro. */
export function refreshGitHubRepo(
  repo: GitHubSidebarRepo,
  names: readonly GitHubSidebarFetch[],
  force = false
): Promise<void> {
  const key = repoKey(repo)
  const runs = names
    .filter((name) => force || isStale(key, name))
    .map((name) => {
      const id = `${key}#${name}`
      const running = inflight.get(id)
      if (running) {
        return running
      }
      const started = fetchOne(repo, key, name, force).finally(() => inflight.delete(id))
      inflight.set(id, started)
      return started
    })
  return Promise.all(runs).then(() => undefined)
}

/** Keeps `names` fresh for `repo` while mounted and the window is shown. */
export function useGitHubRepoRefresh(
  repo: GitHubSidebarRepo | null,
  names: readonly GitHubSidebarFetch[]
): void {
  const namesKey = names.join(',')
  useEffect(() => {
    if (!repo) {
      return
    }
    const list = namesKey.split(',') as GitHubSidebarFetch[]
    const run = (): void => void refreshGitHubRepo(repo, list)
    run()
    return installWindowVisibilityInterval({ run, intervalMs: TICK_MS, slowWhileUnfocused: true })
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- the repo is keyed by its target and id.
  }, [repo?.repoId, repo ? repoKey(repo) : null, namesKey])
}
