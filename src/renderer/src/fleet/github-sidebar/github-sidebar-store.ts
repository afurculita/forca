// Forca fork: the right-sidebar GitHub tab's last answers per repo, kept across restarts so the tab
// shows at once and then refreshes (fleet/plans/github-sidebar.md).
import { create } from 'zustand'
import type {
  GitHubRepoAlerts,
  GitHubRepoBranch,
  GitHubRepoDeployment,
  GitHubRepoRelease,
  GitHubRepoRun,
  GitHubRepoRunStatus
} from '../../../../shared/fleet/github-repo/github-repo-types'
import type { GitHubWorkItem } from '../../../../shared/github/work-items/work-item-types'

export type WorkItemList = { items: GitHubWorkItem[]; total: number; forYou: number }

export type GitHubSidebarData = {
  status: GitHubRepoRunStatus
  runs: GitHubRepoRun[]
  prs: WorkItemList
  issues: WorkItemList
  branches: GitHubRepoBranch[]
  releases: GitHubRepoRelease[]
  deployments: GitHubRepoDeployment[]
  alerts: GitHubRepoAlerts
}
export type GitHubSidebarKey = keyof GitHubSidebarData

type Entry<K extends GitHubSidebarKey> = { data: GitHubSidebarData[K]; at: number }

export type GitHubRepoView = {
  entries: { [K in GitHubSidebarKey]?: Entry<K> }
  errors: Partial<Record<GitHubSidebarKey, { message: string; at: number }>>
  noRepo?: boolean
  /** Sections the user folded, by section id. */
  folded: Record<string, boolean>
}

type GitHubSidebarState = { repos: Record<string, GitHubRepoView> }

const STORAGE_KEY = 'forca.githubSidebar.v1'
const MAX_REPOS = 20
const EMPTY: GitHubRepoView = { entries: {}, errors: {}, folded: {} }

function load(): Record<string, GitHubRepoView> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, GitHubRepoView>) : {}
  } catch {
    return {}
  }
}

export const useGitHubSidebar = create<GitHubSidebarState>(() => ({ repos: load() }))

let saveTimer: ReturnType<typeof setTimeout> | null = null
useGitHubSidebar.subscribe((state) => {
  if (saveTimer) {
    clearTimeout(saveTimer)
  }
  saveTimer = setTimeout(() => {
    const keep = Object.entries(state.repos).slice(-MAX_REPOS)
    const repos = Object.fromEntries(keep.map(([key, view]) => [key, { ...view, errors: {} }]))
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(repos))
    } catch {
      // Why: a full or blocked storage only loses the instant view after a restart.
    }
  }, 1000)
})

export function repoView(key: string): GitHubRepoView {
  return useGitHubSidebar.getState().repos[key] ?? EMPTY
}

export function useRepoView(key: string | null): GitHubRepoView {
  return useGitHubSidebar((s) => (key ? (s.repos[key] ?? EMPTY) : EMPTY))
}

function update(key: string, change: (view: GitHubRepoView) => GitHubRepoView): void {
  useGitHubSidebar.setState((s) => {
    const { [key]: current = EMPTY, ...rest } = s.repos
    // Why: re-adding at the end keeps the newest repos when storage is trimmed.
    return { repos: { ...rest, [key]: change(current) } }
  })
}

export function setEntry<K extends GitHubSidebarKey>(
  key: string,
  name: K,
  data: GitHubSidebarData[K]
): void {
  update(key, (view) => ({
    ...view,
    noRepo: false,
    entries: { ...view.entries, [name]: { data, at: Date.now() } },
    errors: { ...view.errors, [name]: undefined }
  }))
}

export function setError(key: string, name: GitHubSidebarKey, error: string, noRepo = false): void {
  update(key, (view) => ({
    ...view,
    noRepo: noRepo || view.noRepo,
    errors: { ...view.errors, [name]: { message: error, at: Date.now() } }
  }))
}

export function setFolded(key: string, section: string, folded: boolean): void {
  update(key, (view) => ({ ...view, folded: { ...view.folded, [section]: folded } }))
}
