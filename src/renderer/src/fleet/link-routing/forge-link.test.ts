import { describe, expect, it } from 'vitest'
import { forgeTarget, matchForgeLink, type ForgeRepo, type ForgeWorkspace } from './forge-link'

const repos: ForgeRepo[] = [
  { id: 'api', remoteKey: 'github.com/acme/api', upstreamKey: null },
  { id: 'fork', remoteKey: 'github.com/me/orca', upstreamKey: 'github.com/stablyai/orca' },
  { id: 'web', remoteKey: 'gitlab.com/acme/front/web', upstreamKey: null }
]

function workspace(overrides: Partial<ForgeWorkspace> & { id: string }): ForgeWorkspace {
  return {
    repoId: 'api',
    branch: 'refs/heads/main',
    linkedPR: null,
    linkedIssue: null,
    ...overrides
  }
}

const workspaces: ForgeWorkspace[] = [
  workspace({ id: 'api-main' }),
  workspace({ id: 'api-login', branch: 'refs/heads/fix/login', linkedPR: 42 }),
  workspace({ id: 'api-fix', branch: 'refs/heads/fix', linkedIssue: 7 }),
  workspace({ id: 'orca-tabs', repoId: 'fork', branch: 'refs/heads/tabs', linkedPR: 9001 }),
  workspace({ id: 'web-mr', repoId: 'web', branch: 'refs/heads/feat', linkedGitLabMR: 12 })
]

describe('forgeTarget', () => {
  it('reads pull requests, merge requests, issues and branches', () => {
    expect(forgeTarget(['pull', '42', 'files'])).toEqual({ kind: 'pr', number: 42 })
    expect(forgeTarget(['merge_requests', '12'])).toEqual({ kind: 'mr', number: 12 })
    expect(forgeTarget(['issues', '7'])).toEqual({ kind: 'issue', number: 7 })
    expect(forgeTarget(['tree', 'fix', 'login', 'src'])).toEqual({
      kind: 'branch',
      path: 'fix/login/src'
    })
    expect(forgeTarget(['compare', 'main...fix%2Flogin'])).toEqual({
      kind: 'branch',
      path: 'fix/login'
    })
  })

  it('treats anything else as the repo', () => {
    expect(forgeTarget([])).toEqual({ kind: 'repo' })
    expect(forgeTarget(['pulls'])).toEqual({ kind: 'repo' })
    expect(forgeTarget(['issues', 'new'])).toEqual({ kind: 'repo' })
    expect(forgeTarget(['actions', 'runs', '5'])).toEqual({ kind: 'repo' })
  })
})

describe('matchForgeLink', () => {
  it('finds the workspace with the linked PR', () => {
    const match = matchForgeLink('https://github.com/acme/api/pull/42/files', repos, workspaces)
    expect(match?.workspaceId).toBe('api-login')
    expect(match?.repoName).toBe('acme/api')
  })

  it('matches a fork by its parent repo', () => {
    const match = matchForgeLink('https://github.com/stablyai/orca/pull/9001', repos, workspaces)
    expect(match?.repoIds).toEqual(['fork'])
    expect(match?.workspaceId).toBe('orca-tabs')
  })

  it('picks the longest branch a tree link starts with', () => {
    const match = matchForgeLink(
      'https://github.com/acme/api/tree/fix/login/src/app.ts',
      repos,
      workspaces
    )
    expect(match?.workspaceId).toBe('api-login')
    expect(match?.branch).toBe('fix/login')
  })

  it('finds a linked issue', () => {
    expect(
      matchForgeLink('https://github.com/acme/api/issues/7', repos, workspaces)?.workspaceId
    ).toBe('api-fix')
  })

  it('reads GitLab subgroup repos and merge requests', () => {
    const match = matchForgeLink(
      'https://gitlab.com/acme/front/web/-/merge_requests/12/diffs',
      repos,
      workspaces
    )
    expect(match?.repoIds).toEqual(['web'])
    expect(match?.workspaceId).toBe('web-mr')
  })

  it('returns a repo-wide match when no workspace is named', () => {
    const match = matchForgeLink('https://github.com/acme/api/pull/99', repos, workspaces)
    expect(match?.repoIds).toEqual(['api'])
    expect(match?.workspaceId).toBeNull()
  })

  it('ignores case and www', () => {
    expect(matchForgeLink('https://www.GitHub.com/Acme/API', repos, workspaces)?.repoIds).toEqual([
      'api'
    ])
  })

  it('does not match other repos, sites or schemes', () => {
    expect(matchForgeLink('https://github.com/acme/other', repos, workspaces)).toBeNull()
    expect(matchForgeLink('https://github.com/acme', repos, workspaces)).toBeNull()
    expect(matchForgeLink('https://example.com/acme/api', repos, workspaces)).toBeNull()
    expect(matchForgeLink('mailto:a@b.c', repos, workspaces)).toBeNull()
    expect(matchForgeLink('not a url', repos, workspaces)).toBeNull()
  })

  it('does not take a workspace from another repo with the same PR number', () => {
    const match = matchForgeLink('https://github.com/acme/api/pull/9001', repos, workspaces)
    expect(match?.workspaceId).toBeNull()
  })
})
