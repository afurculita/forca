// Forca fork: which GitHub repos are on this computer, for the GitHub tools (fleet/plans/
// essential-sites.md, step 7, FOR-401): "owner/repo" in lower case, one per line, for each added
// repo whose remote (or fork parent) is on github.com. A string, so the page script runs again
// only when the list really changes.
import { useAppStoreFields } from '@/store/use-app-store-keys'

export function githubRepoList(
  repos: readonly {
    gitRemoteIdentity?: { canonicalKey: string } | null
    upstream?: { host?: string | null; owner: string; repo: string } | null
  }[]
): string {
  const names = new Set<string>()
  for (const repo of repos) {
    const key = repo.gitRemoteIdentity?.canonicalKey ?? ''
    const parts = key.toLowerCase().split('/')
    if (parts.length === 3 && parts[0] === 'github.com') {
      names.add(`${parts[1]}/${parts[2].replace(/\.git$/, '')}`)
    }
    const up = repo.upstream
    if (up && (up.host ?? 'github.com') === 'github.com') {
      names.add(`${up.owner}/${up.repo}`.toLowerCase())
    }
  }
  return [...names].sort().join('\n')
}

export function useGithubRepos(): string {
  return useAppStoreFields(['repos'], (s) => githubRepoList(s.repos))
}
