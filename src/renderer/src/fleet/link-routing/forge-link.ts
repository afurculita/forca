/**
 * Forca fork (fleet/plans/link-routing.md, step 1): which workspace a GitHub or GitLab link
 * belongs to. Pure, so it is easy to test; `route-link.ts` feeds it the store.
 */

export type ForgeRepo = {
  id: string
  /** `github.com/owner/repo`, from the repo's remote. */
  remoteKey: string | null
  /** The fork's parent, `github.com/owner/repo`. */
  upstreamKey: string | null
}

export type ForgeWorkspace = {
  id: string
  repoId: string
  branch: string
  linkedPR: number | null
  linkedIssue: number | null
  linkedGitLabMR?: number | null
  linkedGitLabIssue?: number | null
}

export type ForgeTarget =
  | { kind: 'pr'; number: number }
  | { kind: 'mr'; number: number }
  | { kind: 'issue'; number: number }
  | { kind: 'branch'; path: string }
  | { kind: 'repo' }

export type ForgeMatch = {
  /** The repos the link's address belongs to (a repo and its forks can share one). */
  repoIds: string[]
  /** `owner/repo`, for the "why" line. */
  repoName: string
  /** The workspace the link names (its PR, issue or branch), or null for a repo-wide link. */
  workspaceId: string | null
  target: ForgeTarget
  /** The branch a `tree/` link named, once matched to a workspace. */
  branch?: string
  /** The path after `owner/repo` (GitLab: after `/-/`), for link actions (step 5). */
  rest: string[]
}

function lower(value: string | null | undefined): string | null {
  const trimmed = value?.trim().replace(/\/+$/, '').toLowerCase()
  return trimmed ? trimmed : null
}

export function shortBranch(branch: string): string {
  return branch.replace(/^refs\/heads\//, '')
}

function positive(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) {
    return null
  }
  const number = Number(value)
  return number > 0 ? number : null
}

function decodeAll(parts: readonly string[]): string {
  return parts
    .map((part) => {
      try {
        return decodeURIComponent(part)
      } catch {
        return part
      }
    })
    .join('/')
}

/** What the part of the path after `owner/repo` (GitLab: after `/-/`) points at. */
export function forgeTarget(rest: readonly string[]): ForgeTarget {
  const [head, value] = rest
  const number = positive(value)
  if (number !== null && (head === 'pull' || head === 'pulls')) {
    return { kind: 'pr', number }
  }
  if (number !== null && head === 'merge_requests') {
    return { kind: 'mr', number }
  }
  if (number !== null && head === 'issues') {
    return { kind: 'issue', number }
  }
  if (head === 'tree' && rest.length > 1) {
    return { kind: 'branch', path: decodeAll(rest.slice(1)) }
  }
  if (head === 'compare' && value) {
    // `compare/main...feature`: the branch being compared is the one after the dots.
    const compared = decodeAll(rest.slice(1)).split('...').pop()
    return compared ? { kind: 'branch', path: compared } : { kind: 'repo' }
  }
  return { kind: 'repo' }
}

/**
 * The repos whose remote is this address. The longest matching path wins, so a GitLab subgroup
 * repo (`gitlab.com/group/sub/repo`) is found as well as a GitHub `owner/repo`.
 */
function matchRepos(
  url: URL,
  repos: readonly ForgeRepo[]
): { repoIds: string[]; repoName: string; rest: string[] } | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  const segments = url.pathname.split('/').filter(Boolean)
  for (let length = segments.length; length >= 2; length -= 1) {
    const repoPath = segments.slice(0, length)
    const key = `${host}/${repoPath.join('/')}`.toLowerCase().replace(/\.git$/, '')
    const repoIds = repos
      .filter((repo) => lower(repo.remoteKey) === key || lower(repo.upstreamKey) === key)
      .map((repo) => repo.id)
    if (repoIds.length > 0) {
      const rest = segments.slice(length)
      return {
        repoIds,
        repoName: repoPath.slice(-2).join('/'),
        rest: rest[0] === '-' ? rest.slice(1) : rest
      }
    }
  }
  return null
}

/** The branch a `tree/<branch>/<path>` link names: the longest workspace branch it starts with. */
function branchWorkspace(
  path: string,
  workspaces: readonly ForgeWorkspace[]
): { id: string; branch: string } | null {
  let best: { id: string; branch: string } | null = null
  for (const workspace of workspaces) {
    const branch = shortBranch(workspace.branch)
    if (!branch || (path !== branch && !path.startsWith(`${branch}/`))) {
      continue
    }
    if (!best || branch.length > best.branch.length) {
      best = { id: workspace.id, branch }
    }
  }
  return best
}

function namedWorkspace(
  target: ForgeTarget,
  workspaces: readonly ForgeWorkspace[]
): { id: string; branch?: string } | null {
  switch (target.kind) {
    case 'pr':
      return workspaces.find((workspace) => workspace.linkedPR === target.number) ?? null
    case 'mr':
      return workspaces.find((workspace) => workspace.linkedGitLabMR === target.number) ?? null
    case 'issue':
      return (
        workspaces.find(
          (workspace) =>
            workspace.linkedIssue === target.number || workspace.linkedGitLabIssue === target.number
        ) ?? null
      )
    case 'branch':
      return branchWorkspace(target.path, workspaces)
    case 'repo':
      return null
  }
}

/** A GitHub or GitLab link to one of the user's repos, and the workspace it names if any. */
export function matchForgeLink(
  href: string,
  repos: readonly ForgeRepo[],
  workspaces: readonly ForgeWorkspace[]
): ForgeMatch | null {
  let url: URL
  try {
    url = new URL(href)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return null
  }
  const repo = matchRepos(url, repos)
  if (!repo) {
    return null
  }
  const target = forgeTarget(repo.rest)
  const inRepo = workspaces.filter((workspace) => repo.repoIds.includes(workspace.repoId))
  const named = namedWorkspace(target, inRepo)
  return {
    repoIds: repo.repoIds,
    repoName: repo.repoName,
    workspaceId: named?.id ?? null,
    target,
    rest: repo.rest,
    ...(named?.branch ? { branch: named.branch } : {})
  }
}
