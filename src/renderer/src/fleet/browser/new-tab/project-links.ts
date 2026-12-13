import { parseRemoteRepo } from '@/components/right-sidebar/source-control/review/remote-repo'

/** The hosts whose web pages we know how to link to. */
export type ProjectLinkProvider = 'github' | 'gitlab' | 'bitbucket' | 'gitea'

export type ProjectLinkKind = 'repository' | 'pulls' | 'issues' | 'actions' | 'releases' | 'branch'

export type ProjectLink = { kind: ProjectLinkKind; url: string }

export type ProjectLinks = {
  provider: ProjectLinkProvider
  /** `owner/repo`, shown next to the links. */
  repoPath: string
  links: ProjectLink[]
  /** The page that starts a pull request from the branch; null on the default branch. */
  createReviewUrl: string | null
}

type ProviderPaths = Record<Exclude<ProjectLinkKind, 'repository' | 'branch'>, string | null> & {
  branch: (branch: string) => string
  createReview: (branch: string) => string
}

const enc = (branch: string): string => branch.split('/').map(encodeURIComponent).join('/')

const PATHS: Record<ProjectLinkProvider, ProviderPaths> = {
  github: {
    pulls: '/pulls',
    issues: '/issues',
    actions: '/actions',
    releases: '/releases',
    branch: (b) => `/tree/${enc(b)}`,
    createReview: (b) => `/compare/${enc(b)}?expand=1`
  },
  gitlab: {
    pulls: '/-/merge_requests',
    issues: '/-/issues',
    actions: '/-/pipelines',
    releases: '/-/releases',
    branch: (b) => `/-/tree/${enc(b)}`,
    createReview: (b) =>
      `/-/merge_requests/new?merge_request%5Bsource_branch%5D=${encodeURIComponent(b)}`
  },
  bitbucket: {
    pulls: '/pull-requests',
    issues: '/issues',
    actions: '/pipelines',
    releases: null,
    branch: (b) => `/src/${enc(b)}`,
    createReview: (b) => `/pull-requests/new?source=${encodeURIComponent(b)}`
  },
  gitea: {
    pulls: '/pulls',
    issues: '/issues',
    actions: '/actions',
    releases: '/releases',
    branch: (b) => `/src/branch/${enc(b)}`,
    createReview: (b) => `/compare/${enc(b)}`
  }
}

// Why a host guess: self-hosted GitLab and Gitea remotes carry no provider name of their own.
function providerFor(provider: string | null, webBaseUrl: string): ProjectLinkProvider | null {
  if (provider === 'github' || provider === 'gitlab' || provider === 'bitbucket') {
    return provider
  }
  if (provider === 'gitea') {
    return 'gitea'
  }
  if (provider) {
    return null
  }
  let host = ''
  try {
    host = new URL(webBaseUrl).hostname.toLowerCase()
  } catch {
    return null
  }
  if (host.includes('gitlab')) {
    return 'gitlab'
  }
  if (host.includes('gitea') || host.includes('forgejo') || host === 'codeberg.org') {
    return 'gitea'
  }
  if (host.includes('github')) {
    return 'github'
  }
  return null
}

/** `refs/heads/feat/x` → `feat/x`; a detached HEAD has no branch. */
export function shortBranchName(branch: string | null | undefined): string | null {
  const trimmed = branch?.trim().replace(/^refs\/heads\//, '') ?? ''
  return trimmed && trimmed !== 'HEAD' ? trimmed : null
}

/**
 * Builds the project's web links from its git remote, with no network call.
 * Null when there is no remote or its host is not one we know.
 */
export function buildProjectLinks(input: {
  remoteUrl: string | null | undefined
  branch: string | null | undefined
  /** The default branch has nothing to compare, so it gets no "create pull request" link. */
  isDefaultBranch?: boolean
}): ProjectLinks | null {
  if (!input.remoteUrl) {
    return null
  }
  const ref = parseRemoteRepo(input.remoteUrl)
  if (!ref) {
    return null
  }
  const provider = providerFor(ref.provider, ref.webBaseUrl)
  if (!provider) {
    return null
  }
  const base = ref.webBaseUrl.replace(/\/+$/, '')
  const paths = PATHS[provider]
  const links: ProjectLink[] = [{ kind: 'repository', url: base }]
  for (const kind of ['pulls', 'issues', 'actions', 'releases'] as const) {
    const path = paths[kind]
    if (path) {
      links.push({ kind, url: `${base}${path}` })
    }
  }
  const branch = shortBranchName(input.branch)
  if (branch) {
    links.push({ kind: 'branch', url: `${base}${paths.branch(branch)}` })
  }
  return {
    provider,
    repoPath: ref.path,
    links,
    createReviewUrl:
      branch && !input.isDefaultBranch ? `${base}${paths.createReview(branch)}` : null
  }
}

/** Where a failing check run is shown for a pull request page. */
export function failingChecksUrl(reviewUrl: string, provider: string): string {
  const base = reviewUrl.replace(/\/+$/, '')
  if (provider === 'github') {
    return `${base}/checks`
  }
  if (provider === 'gitlab') {
    return `${base}/pipelines`
  }
  return base
}
