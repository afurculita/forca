// Forca fork: the right sidebar's GitHub icon and the repo it follows (fleet/plans/github-sidebar.md).
// The icon hides for a workspace with no GitHub remote; its dot is red when the default branch's
// newest run failed and amber while a run is going.
import { useMemo } from 'react'
import { GitHubIcon } from '@/components/icons/GitHubIcon'
import type { Translate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { ActivityBarItem } from '@/components/right-sidebar/activity-bar/activity-bar-buttons'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import { useActiveWorktree } from '../trackers/sidebar/use-sidebar-work'
import type { GitHubSidebarRepo } from './github-sidebar-client'
import { repoKey, useGitHubRepoRefresh } from './github-sidebar-refresh'
import { useRepoView } from './github-sidebar-store'

export const GITHUB_SIDEBAR_TAB = 'github'

const LOCAL = { kind: 'local' } as const

/** The workspace on screen's repo. A direct-SSH workspace has no runtime target: gh runs here. */
export function useGitHubSidebarRepo(): (GitHubSidebarRepo & { worktreeId: string }) | null {
  const worktree = useActiveWorktree()
  const target = useWorktreeRuntimeTarget(worktree?.id)
  const worktreeId = worktree?.id ?? null
  const repoId = worktree?.repoId ?? null
  return useMemo(
    () => (worktreeId && repoId ? { target: target ?? LOCAL, repoId, worktreeId } : null),
    [worktreeId, repoId, target]
  )
}

export function useGitHubSidebarItems(t: Translate): ActivityBarItem[] {
  const repo = useGitHubSidebarRepo()
  const open = useAppStoreKey('rightSidebarOpen')
  useGitHubRepoRefresh(open ? repo : null, ['status'])
  const view = useRepoView(repo ? repoKey(repo) : null)
  const status = view.entries.status?.data
  const indicator =
    status?.defaultBranchState === 'failure'
      ? 'failure'
      : (status?.running ?? 0) > 0
        ? 'pending'
        : undefined
  const hidden = !repo || view.noRepo === true
  const title = t('fleet.githubSidebar.tab', 'GitHub')
  return useMemo(
    () =>
      hidden
        ? []
        : [
            {
              id: GITHUB_SIDEBAR_TAB,
              icon: GitHubTabIcon,
              title,
              shortcut: '',
              gitOnly: true,
              ...(indicator ? { statusIndicator: indicator } : {})
            }
          ],
    [hidden, indicator, title]
  )
}

function GitHubTabIcon({
  size = 16,
  className
}: {
  size?: number
  className?: string
}): React.JSX.Element {
  return <GitHubIcon width={size} height={size} className={className} />
}
