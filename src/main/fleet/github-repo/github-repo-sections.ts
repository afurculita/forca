// Forca fork: the GitHub tab's branches, releases, deployments and security alerts
// (fleet/plans/github-sidebar.md).
import type {
  GitHubAlertCounts,
  GitHubRepoAlerts,
  GitHubRepoBranch,
  GitHubRepoDeployment,
  GitHubRepoRelease
} from '../../../shared/fleet/github-repo/github-repo-types'
import { extractExecError } from '../../git/command-runner/process-capture/exec-error'
import { asArray, asRecord, isNoAccess, isNotFound, num, str, type RepoGh } from './github-repo-gh'
import { defaultBranchOf } from './github-repo-runs'

const SECTION_ROWS = 5

const BRANCH_CANDIDATES = 10

/** Branches pushed most recently; GraphQL's TAG_COMMIT_DATE order is wrong on repos with many branches. */
async function recentlyPushedBranches(gh: RepoGh, base: string): Promise<string[]> {
  const activity = await gh.getJson(`${gh.repoPath}/activity?activity_type=push&per_page=50`)
  const names: string[] = []
  for (const entry of asArray(activity)) {
    const name = str(asRecord(entry).ref)?.replace(/^refs\/heads\//, '')
    if (name && name !== base && !names.includes(name)) {
      names.push(name)
    }
  }
  return names.slice(0, BRANCH_CANDIDATES)
}

// Why: on each branch, compare(headRef: default) puts the branch as base, so GitHub's
// aheadBy is the branch's "behind" and behindBy its "ahead".
function branchesQuery(count: number): string {
  const names = Array.from({ length: count }, (_, i) => `$n${i}: String!`).join(', ')
  const refs = Array.from(
    { length: count },
    (_, i) => `b${i}: ref(qualifiedName: $n${i}) {
      name
      target { ... on Commit { committedDate } }
      compare(headRef: $base) { aheadBy behindBy }
      associatedPullRequests(first: 1, states: OPEN) { nodes { number } }
    }`
  ).join('\n')
  return `query($owner: String!, $name: String!, $base: String!, ${names}) {
  repository(owner: $owner, name: $name) { ${refs} }
}`
}

export async function readBranches(gh: RepoGh): Promise<GitHubRepoBranch[]> {
  const base = await defaultBranchOf(gh)
  const candidates = await recentlyPushedBranches(gh, base)
  if (candidates.length === 0) {
    return []
  }
  const variables: Record<string, string> = {
    owner: gh.ownerRepo.owner,
    name: gh.ownerRepo.repo,
    base
  }
  candidates.forEach((name, i) => {
    variables[`n${i}`] = `refs/heads/${name}`
  })
  const data = await gh.graphql(branchesQuery(candidates.length), variables)
  const repository = asRecord(asRecord(asRecord(data).data).repository)
  // Why: a deleted branch's ref is null, so it drops out here.
  const nodes = candidates.map((_, i) => repository[`b${i}`])
  return nodes
    .map((value): GitHubRepoBranch | null => {
      const node = asRecord(value)
      const name = str(node.name)
      if (!name) {
        return null
      }
      const compare = asRecord(node.compare)
      const pr = asRecord(asArray(asRecord(node.associatedPullRequests).nodes)[0])
      return {
        name,
        ahead: num(compare.behindBy),
        behind: num(compare.aheadBy),
        committedAt: str(asRecord(node.target).committedDate),
        pullRequest: num(pr.number)
      }
    })
    .filter((branch): branch is GitHubRepoBranch => branch !== null)
    .slice(0, SECTION_ROWS)
}

export async function readReleases(gh: RepoGh): Promise<GitHubRepoRelease[]> {
  const list = await gh.getJson(`${gh.repoPath}/releases?per_page=${SECTION_ROWS}`)
  return asArray(list)
    .map((value): GitHubRepoRelease | null => {
      const release = asRecord(value)
      const tag = str(release.tag_name)
      const url = str(release.html_url)
      if (!tag || !url) {
        return null
      }
      return {
        name: str(release.name) ?? tag,
        tag,
        draft: release.draft === true,
        prerelease: release.prerelease === true,
        publishedAt: str(release.published_at),
        url
      }
    })
    .filter((release): release is GitHubRepoRelease => release !== null)
}

const DEPLOYMENTS_QUERY = `query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    deployments(first: 40, orderBy: {field: CREATED_AT, direction: DESC}) {
      nodes {
        environment
        createdAt
        commitOid
        state
        latestStatus { state environmentUrl logUrl }
      }
    }
  }
}`

/** One row per environment: its newest deployment. */
export async function readDeployments(gh: RepoGh): Promise<GitHubRepoDeployment[]> {
  const data = await gh.graphql(DEPLOYMENTS_QUERY, {
    owner: gh.ownerRepo.owner,
    name: gh.ownerRepo.repo
  })
  const nodes = asArray(
    asRecord(asRecord(asRecord(asRecord(data).data).repository).deployments).nodes
  )
  const byEnvironment = new Map<string, GitHubRepoDeployment>()
  for (const value of nodes) {
    const node = asRecord(value)
    const environment = str(node.environment)
    const createdAt = str(node.createdAt)
    if (!environment || !createdAt || byEnvironment.has(environment)) {
      continue
    }
    const status = asRecord(node.latestStatus)
    byEnvironment.set(environment, {
      environment,
      state: (str(status.state) ?? str(node.state) ?? 'unknown').toLowerCase(),
      createdAt,
      commit: str(node.commitOid)?.slice(0, 7) ?? null,
      url: str(status.environmentUrl) ?? str(status.logUrl)
    })
  }
  return [...byEnvironment.values()]
}

const emptyCounts = (): GitHubAlertCounts => ({ critical: 0, high: 0, medium: 0, low: 0 })

function countInto(counts: GitHubAlertCounts, severity: string | null): void {
  switch (severity) {
    case 'critical':
      counts.critical += 1
      return
    case 'high':
    case 'error':
      counts.high += 1
      return
    case 'medium':
    case 'moderate':
    case 'warning':
      counts.medium += 1
      return
    default:
      counts.low += 1
  }
}

async function readAlertKind(
  gh: RepoGh,
  path: string,
  severityOf: (alert: Record<string, unknown>) => string | null
): Promise<GitHubAlertCounts | 'noAccess'> {
  try {
    const counts = emptyCounts()
    for (const alert of asArray(
      await gh.getJson(`${gh.repoPath}/${path}?state=open&per_page=100`)
    )) {
      countInto(counts, severityOf(asRecord(alert))?.toLowerCase() ?? null)
    }
    return counts
  } catch (err) {
    // Why: a 404 means the scanner is not set up (nothing to show); a 403 means no access.
    if (isNotFound(err)) {
      return emptyCounts()
    }
    if (isNoAccess(extractExecError(err).stderr)) {
      return 'noAccess'
    }
    throw err
  }
}

export async function readAlerts(gh: RepoGh): Promise<GitHubRepoAlerts> {
  const [dependabot, codeScanning] = await Promise.all([
    readAlertKind(gh, 'dependabot/alerts', (alert) =>
      str(asRecord(alert.security_advisory).severity)
    ),
    readAlertKind(gh, 'code-scanning/alerts', (alert) => {
      const rule = asRecord(alert.rule)
      return str(rule.security_severity_level) ?? str(rule.severity)
    })
  ])
  return { dependabot, codeScanning }
}
